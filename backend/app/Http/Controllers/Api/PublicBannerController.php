<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use Illuminate\Http\JsonResponse;

class PublicBannerController extends Controller
{
    public function index(): JsonResponse
    {
        $banners = Banner::where('is_active', true)
            ->orderBy('order_index')
            ->orderByDesc('created_at')
            ->get()
            ->map->toPublicArray();

        return response()->json(['data' => $banners]);
    }
}
