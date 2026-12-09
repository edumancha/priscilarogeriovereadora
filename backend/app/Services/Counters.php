<?php

namespace App\Services;

use App\Models\Comment;
use App\Models\Project;
use App\Models\Suggestion;
use App\Models\Vote;

/**
 * Mantém os contadores desnormalizados (votos e comentários aprovados)
 * sempre recalculados a partir das tabelas de origem.
 */
class Counters
{
    public static function model(string $itemType): string
    {
        return $itemType === 'project' ? Project::class : Suggestion::class;
    }

    public static function refreshComments(string $itemType, string $itemId): void
    {
        $count = Comment::where('item_type', $itemType)
            ->where('item_id', $itemId)
            ->where('status', 'aprovado')
            ->count();

        self::model($itemType)::whereKey($itemId)->update(['comments_count' => $count]);
    }

    public static function refreshVotes(string $itemType, string $itemId): array
    {
        $base = Vote::where('item_type', $itemType)->where('item_id', $itemId);

        $counts = [
            'votes_up' => (clone $base)->where('vote', 'up')->count(),
            'votes_down' => (clone $base)->where('vote', 'down')->count(),
        ];

        self::model($itemType)::whereKey($itemId)->update($counts);

        return $counts;
    }
}
