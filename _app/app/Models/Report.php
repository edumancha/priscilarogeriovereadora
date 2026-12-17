<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\DB;

class Report extends Model
{
    use HasUuids;

    protected $fillable = [
        'protocol', 'reporter_name', 'reporter_contact', 'category', 'title', 'description',
        'location', 'neighborhood', 'status', 'priority', 'internal_notes', 'assigned_to', 'ip_hash',
    ];

    protected $hidden = ['ip_hash'];

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** Próximo protocolo do ano: DEN-2026-00001 */
    public static function nextProtocol(): string
    {
        $prefix = 'DEN-'.now()->format('Y').'-';

        $last = DB::table('reports')
            ->where('protocol', 'like', $prefix.'%')
            ->orderByDesc('protocol')
            ->value('protocol');

        $next = $last ? ((int) substr($last, strlen($prefix))) + 1 : 1;

        return $prefix.str_pad((string) $next, 5, '0', STR_PAD_LEFT);
    }
}
