<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Suggestion;
use App\Support\Fingerprint;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PublicSuggestionController extends Controller
{
    /** Intervalo mínimo entre sugestões do mesmo dispositivo/IP */
    private const COOLDOWN_MINUTES = 10;

    public function index(): JsonResponse
    {
        $suggestions = Suggestion::approved()
            ->orderByDesc('created_at')
            ->get()
            ->map->toPublicArray();

        return response()->json(['data' => $suggestions]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'min:5', 'max:200'],
            'description' => ['required', 'string', 'min:10', 'max:3000'],
            'category' => ['required', Rule::in(Options::categoryKeys())],
            'neighborhood' => ['nullable', 'string', 'max:120'],
            'is_anonymous' => ['boolean'],
            'author_name' => ['nullable', 'string', 'max:120', 'required_if:is_anonymous,false'],
        ], [
            'author_name.required_if' => 'Informe seu nome ou envie como anônimo.',
        ]);

        $deviceHash = Fingerprint::device($request);
        $ipHash = Fingerprint::ip($request);

        $last = Suggestion::query()
            ->where(function ($q) use ($deviceHash, $ipHash) {
                if ($deviceHash) {
                    $q->orWhere('device_hash', $deviceHash);
                }
                if ($ipHash) {
                    $q->orWhere('ip_hash', $ipHash);
                }
            })
            ->where('created_at', '>=', now()->subMinutes(self::COOLDOWN_MINUTES))
            ->latest()
            ->first();

        if (($deviceHash || $ipHash) && $last) {
            $wait = (int) max(1, ceil(now()->diffInSeconds($last->created_at->copy()->addMinutes(self::COOLDOWN_MINUTES)) / 60));

            return response()->json([
                'message' => "Aguarde {$wait} minuto(s) antes de enviar outra sugestão.",
                'wait_minutes' => $wait,
            ], 429);
        }

        $anonymous = $data['is_anonymous'] ?? true;

        $suggestion = Suggestion::create([
            'title' => trim($data['title']),
            'description' => trim($data['description']),
            'category' => $data['category'],
            'neighborhood' => isset($data['neighborhood']) ? trim($data['neighborhood']) ?: null : null,
            'is_anonymous' => $anonymous,
            'author_name' => $anonymous ? null : trim((string) ($data['author_name'] ?? '')),
            'moderation' => 'pendente',
            'status' => 'recebida',
            'device_hash' => $deviceHash,
            'ip_hash' => $ipHash,
        ]);

        return response()->json([
            'message' => 'Sugestão enviada! Ela aparecerá no fórum assim que for aprovada pela equipe do mandato.',
            'id' => $suggestion->id,
        ], 201);
    }
}
