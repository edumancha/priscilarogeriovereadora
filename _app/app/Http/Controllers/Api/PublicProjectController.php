<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;

class PublicProjectController extends Controller
{
    public function index(): JsonResponse
    {
        $projects = Project::visible()
            ->orderBy('order_index')
            ->orderByDesc('created_at')
            ->get()
            ->map->toPublicArray();

        return response()->json(['data' => $projects]);
    }
}
