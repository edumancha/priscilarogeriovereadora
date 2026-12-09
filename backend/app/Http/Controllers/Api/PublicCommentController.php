<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Project;
use App\Models\Suggestion;
use App\Support\Fingerprint;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PublicCommentController extends Controller
{
    public function index(string $itemType, string $itemId): JsonResponse
    {
        abort_unless(in_array($itemType, Options::ITEM_TYPES, true), 404);

        $comments = Comment::where('item_type', $itemType)
            ->where('item_id', $itemId)
            ->where('status', 'aprovado')
            ->orderByDesc('created_at')
            ->get()
            ->map->toPublicArray();

        return response()->json(['data' => $comments]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'item_type' => ['required', Rule::in(Options::ITEM_TYPES)],
            'item_id' => ['required', 'uuid'],
            'content' => ['required', 'string', 'min:3', 'max:1000'],
            'author_name' => ['nullable', 'string', 'max:80'],
        ], [
            'content.min' => 'Comentário muito curto.',
            'content.max' => 'Comentário muito longo (máx. 1000 caracteres).',
        ]);

        $item = $data['item_type'] === 'project'
            ? Project::find($data['item_id'])
            : Suggestion::find($data['item_id']);

        if (! $item || ! $item->isVisible()) {
            return response()->json(['message' => 'Item não encontrado.'], 404);
        }

        if ($item instanceof Project && ! $item->allow_comments) {
            return response()->json(['message' => 'Os comentários deste projeto estão encerrados.'], 422);
        }

        $name = trim((string) ($data['author_name'] ?? ''));

        Comment::create([
            'item_type' => $data['item_type'],
            'item_id' => $item->id,
            'content' => trim($data['content']),
            'author_name' => $name !== '' ? mb_substr($name, 0, 80) : null,
            'is_anonymous' => $name === '',
            'status' => 'pendente',
            'device_hash' => Fingerprint::device($request),
            'ip_hash' => Fingerprint::ip($request),
        ]);

        return response()->json([
            'message' => 'Comentário enviado! Ele aparecerá aqui depois de aprovado pela equipe.',
        ], 201);
    }
}
