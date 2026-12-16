<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Project;
use App\Models\Report;
use App\Models\Suggestion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $canReports = $request->user()->canViewReports();

        $data = [
            'projects' => [
                'total' => Project::count(),
                'published' => Project::visible()->count(),
                'drafts' => Project::where(fn ($q) => $q->where('is_published', false)->orWhere('status', 'rascunho'))->count(),
                'votes' => (int) Project::sum('votes_up') + (int) Project::sum('votes_down'),
            ],
            'comments' => [
                'pending' => Comment::where('status', 'pendente')->count(),
                'approved' => Comment::where('status', 'aprovado')->count(),
            ],
            'suggestions' => [
                'pending' => Suggestion::where('moderation', 'pendente')->count(),
                'approved' => Suggestion::where('moderation', 'aprovada')->count(),
                'open' => Suggestion::where('moderation', 'aprovada')
                    ->whereNotIn('status', ['concluida', 'nao_viavel'])->count(),
            ],
            'reports' => null,
            'top_projects' => Project::visible()
                ->orderByRaw('(votes_up - votes_down) desc')
                ->limit(5)
                ->get(['id', 'title', 'votes_up', 'votes_down', 'comments_count']),
            'latest_pending_comments' => Comment::where('status', 'pendente')
                ->latest()
                ->limit(5)
                ->get(['id', 'item_type', 'item_id', 'author_name', 'is_anonymous', 'content', 'created_at']),
        ];

        if ($canReports) {
            $data['reports'] = [
                'pending' => Report::where('status', 'pending')->count(),
                'in_review' => Report::where('status', 'in_review')->count(),
                'urgent' => Report::whereIn('status', ['pending', 'in_review'])
                    ->whereIn('priority', ['high', 'urgent'])->count(),
                'total' => Report::count(),
            ];
        }

        return response()->json($data);
    }
}
