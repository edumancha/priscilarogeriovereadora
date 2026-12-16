<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Suggestion;
use App\Models\Vote;
use App\Services\Counters;
use App\Support\Fingerprint;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PublicVoteController extends Controller
{
    /**
     * Mesmo comportamento do site original: votar de novo no mesmo
     * sentido retira o voto; votar no sentido oposto troca o voto.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'item_type' => ['required', Rule::in(Options::ITEM_TYPES)],
            'item_id' => ['required', 'uuid'],
            'vote' => ['required', Rule::in(['up', 'down'])],
        ]);

        $item = $data['item_type'] === 'project'
            ? Project::find($data['item_id'])
            : Suggestion::find($data['item_id']);

        if (! $item || ! $item->isVisible()) {
            return response()->json(['message' => 'Item não encontrado.'], 404);
        }

        if ($item instanceof Project && ! $item->allow_votes) {
            return response()->json(['message' => 'A votação deste projeto está encerrada.'], 422);
        }

        $voter = Fingerprint::voter($request);

        $result = DB::transaction(function () use ($data, $item, $voter, $request) {
            $existing = Vote::where('item_type', $data['item_type'])
                ->where('item_id', $item->id)
                ->where('voter_hash', $voter)
                ->lockForUpdate()
                ->first();

            $userVote = $data['vote'];

            if ($existing && $existing->vote === $data['vote']) {
                $existing->delete();
                $userVote = null;
            } elseif ($existing) {
                $existing->update(['vote' => $data['vote'], 'ip_hash' => Fingerprint::ip($request)]);
            } else {
                Vote::create([
                    'item_type' => $data['item_type'],
                    'item_id' => $item->id,
                    'vote' => $data['vote'],
                    'voter_hash' => $voter,
                    'ip_hash' => Fingerprint::ip($request),
                ]);
            }

            return Counters::refreshVotes($data['item_type'], $item->id) + ['user_vote' => $userVote];
        });

        return response()->json(['success' => true] + $result);
    }
}
