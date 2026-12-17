<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Comment extends Model
{
    use HasUuids;

    protected $fillable = [
        'item_type', 'item_id', 'author_name', 'is_anonymous', 'content',
        'status', 'moderated_at', 'moderated_by', 'device_hash', 'ip_hash',
    ];

    protected $hidden = ['device_hash', 'ip_hash'];

    protected function casts(): array
    {
        return [
            'is_anonymous' => 'boolean',
            'moderated_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'item_id');
    }

    public function suggestion(): BelongsTo
    {
        return $this->belongsTo(Suggestion::class, 'item_id');
    }

    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderated_by');
    }

    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            'content' => $this->content,
            'author_name' => $this->is_anonymous ? null : $this->author_name,
            'is_anonymous' => $this->is_anonymous,
            'created_at' => $this->created_at,
        ];
    }
}
