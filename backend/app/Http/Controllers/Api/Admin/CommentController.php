<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Project;
use App\Models\Suggestion;
use App\Services\Counters;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CommentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in([...Options::COMMENT_STATUS, 'todos'])],
            'item_type' => ['nullable', Rule::in(Options::ITEM_TYPES)],
            'item_id' => ['nullable', 'uuid'],
        ]);

        $status = $request->query('status', 'pendente');

        $query = Comment::query()->with('moderator:id,name')->latest();

        if ($status !== 'todos') {
            $query->where('status', $status);
        }
        if ($type = $request->query('item_type')) {
            $query->where('item_type', $type);
        }
        if ($itemId = $request->query('item_id')) {
            $query->where('item_id', $itemId);
        }
        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($q) => $q->where('content', 'like', "%{$search}%")
                ->orWhere('author_name', 'like', "%{$search}%"));
        }

        $page = $query->paginate(min(100, max(10, (int) $request->query('per_page', 30))));

        return response()->json([
            'data' => $this->withItemTitles($page->getCollection()),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
            'counts' => Comment::select('status', DB::raw('count(*) as total'))
                ->groupBy('status')->pluck('total', 'status'),
        ]);
    }

    /** Aprova ou rejeita um ou vários comentários */
    public function moderate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['uuid'],
            'status' => ['required', Rule::in(Options::COMMENT_STATUS)],
        ]);

        $comments = Comment::whereIn('id', $data['ids'])->get();

        DB::transaction(function () use ($comments, $data, $request) {
            foreach ($comments as $comment) {
                $comment->update([
                    'status' => $data['status'],
                    'moderated_at' => now(),
                    'moderated_by' => $request->user()->id,
                ]);
            }

            $comments->unique(fn ($c) => $c->item_type.$c->item_id)
                ->each(fn ($c) => Counters::refreshComments($c->item_type, $c->item_id));
        });

        $label = ['pendente' => 'voltaram para pendentes', 'aprovado' => 'aprovados', 'rejeitado' => 'rejeitados'][$data['status']];

        return response()->json(['message' => $comments->count().' comentário(s) '.$label.'.']);
    }

    public function destroy(Comment $comment): JsonResponse
    {
        $comment->delete();
        Counters::refreshComments($comment->item_type, $comment->item_id);

        return response()->json(['message' => 'Comentário excluído.']);
    }

    private function withItemTitles(Collection $comments): Collection
    {
        $projects = Project::whereIn('id', $comments->where('item_type', 'project')->pluck('item_id'))
            ->pluck('title', 'id');
        $suggestions = Suggestion::whereIn('id', $comments->where('item_type', 'suggestion')->pluck('item_id'))
            ->pluck('title', 'id');

        return $comments->map(fn (Comment $c) => [
            'id' => $c->id,
            'item_type' => $c->item_type,
            'item_id' => $c->item_id,
            'item_title' => ($c->item_type === 'project' ? $projects : $suggestions)[$c->item_id] ?? '(item removido)',
            'author_name' => $c->author_name,
            'is_anonymous' => $c->is_anonymous,
            'content' => $c->content,
            'status' => $c->status,
            'moderated_at' => $c->moderated_at,
            'moderated_by' => $c->moderator?->name,
            'created_at' => $c->created_at,
        ])->values();
    }
}
