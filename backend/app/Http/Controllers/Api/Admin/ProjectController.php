<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Comment;
use App\Models\Project;
use App\Models\Vote;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Project::query()
            ->withCount('pendingComments')
            ->orderBy('order_index')
            ->orderByDesc('created_at');

        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($q) => $q->where('title', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhere('area', 'like', "%{$search}%"));
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($request->filled('published')) {
            $query->where('is_published', $request->boolean('published'));
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['created_by'] = $request->user()->id;
        $data['updated_by'] = $request->user()->id;

        if (! array_key_exists('order_index', $data)) {
            $data['order_index'] = (int) Project::max('order_index') + 1;
        }

        $project = Project::create($data);

        return response()->json(['data' => $project, 'message' => 'Projeto criado.'], 201);
    }

    public function show(Project $project): JsonResponse
    {
        return response()->json(['data' => $project]);
    }

    public function update(Request $request, Project $project): JsonResponse
    {
        $data = $this->validated($request, partial: true);
        $data['updated_by'] = $request->user()->id;

        $project->update($data);

        return response()->json(['data' => $project->fresh(), 'message' => 'Projeto atualizado.']);
    }

    /** Recebe a lista de IDs na nova ordem */
    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['uuid', 'exists:projects,id'],
        ]);

        DB::transaction(function () use ($data) {
            foreach (array_values($data['ids']) as $index => $id) {
                Project::whereKey($id)->update(['order_index' => $index + 1]);
            }
        });

        return response()->json(['message' => 'Ordem atualizada.']);
    }

    public function destroy(Project $project): JsonResponse
    {
        DB::transaction(function () use ($project) {
            Comment::where('item_type', 'project')->where('item_id', $project->id)->delete();
            Vote::where('item_type', 'project')->where('item_id', $project->id)->delete();
            $project->delete();
        });

        return response()->json(['message' => 'Projeto excluído.']);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'title' => [$req, 'string', 'min:5', 'max:200'],
            'description' => [$req, 'string', 'min:10', 'max:10000'],
            'category' => [$req, Rule::in(Options::categoryKeys())],
            'area' => ['nullable', 'string', 'max:160'],
            'official_url' => ['nullable', 'url:http,https', 'max:500'],
            'status' => ['sometimes', Rule::in(Options::PROJECT_STATUS)],
            'is_published' => ['sometimes', 'boolean'],
            'allow_votes' => ['sometimes', 'boolean'],
            'allow_comments' => ['sometimes', 'boolean'],
            'order_index' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ], [
            'official_url.url' => 'O link do projeto oficial deve ser um endereço completo, começando com http:// ou https://.',
        ]);
    }
}
