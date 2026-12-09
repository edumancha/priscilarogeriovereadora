<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Support\Fingerprint;
use App\Support\Options;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Denúncias: o público só ENVIA. Não existe rota pública de leitura —
 * o conteúdo fica restrito ao painel.
 */
class PublicReportController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reporter_name' => ['required', 'string', 'min:2', 'max:120'],
            'reporter_contact' => ['required', 'string', 'min:5', 'max:160'],
            'category' => ['required', Rule::in(Options::reportCategoryKeys())],
            'title' => ['required', 'string', 'min:5', 'max:160'],
            'description' => ['required', 'string', 'min:20', 'max:2000'],
            'location' => ['nullable', 'string', 'max:200'],
            'neighborhood' => ['nullable', 'string', 'max:120'],
        ]);

        $data = array_map(fn ($v) => is_string($v) ? (trim($v) ?: null) : $v, $data);

        // Protocolo único; tenta de novo se dois envios simultâneos colidirem
        for ($attempt = 0; $attempt < 3; $attempt++) {
            try {
                $report = Report::create($data + [
                    'protocol' => Report::nextProtocol(),
                    'status' => 'pending',
                    'priority' => 'medium',
                    'ip_hash' => Fingerprint::ip($request),
                ]);
                break;
            } catch (QueryException $e) {
                if ($attempt === 2) {
                    throw $e;
                }
            }
        }

        return response()->json([
            'message' => 'Denúncia enviada com sucesso. Sua identidade é protegida.',
            'protocol' => $report->protocol,
        ], 201);
    }
}
