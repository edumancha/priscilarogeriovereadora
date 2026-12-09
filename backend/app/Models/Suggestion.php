<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

class Suggestion extends Model
{
    use HasUuids;

    protected $fillable = [
        'title', 'description', 'category', 'neighborhood', 'author_name', 'is_anonymous',
        'moderation', 'moderated_at', 'moderated_by', 'status', 'admin_response', 'status_updated_at',
        'votes_up', 'votes_down', 'comments_count', 'device_hash', 'ip_hash',
    ];

    protected $hidden = ['device_hash', 'ip_hash'];

    protected function casts(): array
    {
        return [
            'is_anonymous' => 'boolean',
            'moderated_at' => 'datetime',
            'status_updated_at' => 'datetime',
            'votes_up' => 'integer',
            'votes_down' => 'integer',
            'comments_count' => 'integer',
        ];
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('moderation', 'aprovada');
    }

    public function isVisible(): bool
    {
        return $this->moderation === 'aprovada';
    }

    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'category' => $this->category,
            'neighborhood' => $this->neighborhood,
            'author_name' => $this->is_anonymous ? null : $this->author_name,
            'is_anonymous' => $this->is_anonymous,
            'status' => $this->status,
            'admin_response' => $this->admin_response,
            'votes_up' => $this->votes_up,
            'votes_down' => $this->votes_down,
            'comments_count' => $this->comments_count,
            'created_at' => $this->created_at,
        ];
    }
}
