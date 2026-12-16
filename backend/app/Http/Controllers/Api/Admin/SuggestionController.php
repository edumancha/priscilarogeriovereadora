<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Suggestion;
use App\Models\Vote;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SuggestionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'moderation' => ['nullable', Rule::in([...Options::MODERATION, 'todas'])],
            'status' => ['nullable', Rule::in(Options::SUGGESTION_STATUS)],
            'category' => ['nullable', Rule::in(Options::categoryKeys())],
        ]);

        $query = Suggestion::query()->latest();

        $moderation = $request->query('moderation', 'todas');
        if ($moderation !== 'todas') {
            $query->where('moderation', $moderation);
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }
        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhere('author_name', 'like', "%{$search}%")
                ->orWhere('neighborhood', 'like', "%{$search}%"));
        }

        $pending = Comment::where('item_type', 'suggestion')->where('status', 'pendente')
            ->select('item_id', DB::raw('count(*) as total'))->groupBy('item_id')->pluck('total', 'item_id');

        $items = $query->get()->map(fn (Suggestion $s) => $s->toArray() + [
            'pending_comments' => (int) ($pending[$s->id] ?? 0),
        ]);

        return response()->json([
            'data' => $items,
            'counts' => Suggestion::select('moderation', DB::raw('count(*) as total'))
                ->groupBy('moderation')->pluck('total', 'moderation'),
        ]);
    }

    public function update(Request $request, Suggestion $suggestion): JsonResponse
    {
        $data = $request->validate([
            'moderation' => ['sometimes', Rule::in(Options::MODERATION)],
            'status' => ['sometimes', Rule::in(Options::SUGGESTION_STATUS)],
            'admin_response' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'category' => ['sometimes', Rule::in(Options::categoryKeys())],
            'title' => ['sometimes', 'string', 'min:5', 'max:200'],
        ]);

        if (array_key_exists('moderation', $data) && $data['moderation'] !== $suggestion->moderation) {
            $data['moderated_at'] = now();
            $data['moderated_by'] = $request->user()->id;
        }

        if (array_key_exists('status', $data) && $data['status'] !== $suggestion->status) {
            $data['status_updated_at'] = now();
        }

        if (array_key_exists('admin_response', $data)) {
            $data['admin_response'] = trim((string) $data['admin_response']) ?: null;
            $data['status_updated_at'] = now();
        }

        $suggestion->update($data);

        return response()->json(['data' => $suggestion->fresh(), 'message' => 'Sugestão atualizada.']);
    }

    public function destroy(Suggestion $suggestion): JsonResponse
    {
        DB::transaction(function () use ($suggestion) {
            Comment::where('item_type', 'suggestion')->where('item_id', $suggestion->id)->delete();
            Vote::where('item_type', 'suggestion')->where('item_id', $suggestion->id)->delete();
            $suggestion->delete();
        });

        return response()->json(['message' => 'Sugestão excluída.']);
    }
}
