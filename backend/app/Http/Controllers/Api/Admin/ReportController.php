<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Report;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in([...Options::REPORT_STATUS, 'todas', 'abertas'])],
            'priority' => ['nullable', Rule::in(Options::REPORT_PRIORITY)],
            'category' => ['nullable', Rule::in(Options::reportCategoryKeys())],
        ]);

        $query = Report::query()->with('assignee:id,name')
            ->orderByRaw("case priority when 'urgent' then 0 when 'high' then 1 when 'medium' then 2 else 3 end")
            ->orderByDesc('created_at');

        $status = $request->query('status', 'abertas');
        if ($status === 'abertas') {
            $query->whereIn('status', ['pending', 'in_review']);
        } elseif ($status !== 'todas') {
            $query->where('status', $status);
        }
        if ($priority = $request->query('priority')) {
            $query->where('priority', $priority);
        }
        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }
        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhere('protocol', 'like', "%{$search}%")
                ->orWhere('reporter_name', 'like', "%{$search}%")
                ->orWhere('neighborhood', 'like', "%{$search}%"));
        }

        return response()->json([
            'data' => $query->get(),
            'counts' => Report::select('status', DB::raw('count(*) as total'))
                ->groupBy('status')->pluck('total', 'status'),
        ]);
    }

    public function show(Report $report): JsonResponse
    {
        return response()->json(['data' => $report->load('assignee:id,name')]);
    }

    public function update(Request $request, Report $report): JsonResponse
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(Options::REPORT_STATUS)],
            'priority' => ['sometimes', Rule::in(Options::REPORT_PRIORITY)],
            'internal_notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'assigned_to' => ['sometimes', 'nullable', 'exists:users,id'],
        ]);

        $report->update($data);

        return response()->json(['data' => $report->fresh('assignee:id,name'), 'message' => 'Denúncia atualizada.']);
    }

    public function destroy(Report $report): JsonResponse
    {
        $report->delete();

        return response()->json(['message' => 'Denúncia excluída.']);
    }
}
