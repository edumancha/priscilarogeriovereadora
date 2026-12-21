<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasUuids;

    protected $fillable = [
        'title', 'description', 'category', 'area', 'official_url', 'status', 'is_published',
        'allow_votes', 'allow_comments', 'order_index',
        'votes_up', 'votes_down', 'comments_count', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'is_published' => 'boolean',
            'allow_votes' => 'boolean',
            'allow_comments' => 'boolean',
            'order_index' => 'integer',
            'votes_up' => 'integer',
            'votes_down' => 'integer',
            'comments_count' => 'integer',
        ];
    }

    /** Visível no site: publicado e fora de rascunho */
    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('is_published', true)->where('status', '!=', 'rascunho');
    }

    public function isVisible(): bool
    {
        return $this->is_published && $this->status !== 'rascunho';
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function pendingComments(): HasMany
    {
        return $this->hasMany(Comment::class, 'item_id')
            ->where('item_type', 'project')
            ->where('status', 'pendente');
    }

    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'area' => $this->area,
            'official_url' => $this->official_url,
            'status' => $this->status,
            'order_index' => $this->order_index,
            'allow_votes' => $this->allow_votes,
            'allow_comments' => $this->allow_comments,
            'votes_up' => $this->votes_up,
            'votes_down' => $this->votes_down,
            'comments_count' => $this->comments_count,
            'created_at' => $this->created_at,
        ];
    }
}
