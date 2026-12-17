<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Banners da Home. Criação e edição chegam como multipart/form-data via POST
 * (PUT com arquivo não funciona no PHP), por isso a edição é POST /banners/{id}.
 */
class BannerController extends Controller
{
    private const IMAGE_RULES = ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'];

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Banner::orderBy('order_index')->orderByDesc('created_at')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'link_url' => ['nullable', 'string', 'max:500', 'regex:#^(https?://|/)#i'],
            'is_active' => ['sometimes', 'boolean'],
            'image_desktop' => ['required', ...self::IMAGE_RULES],
            'image_mobile' => ['nullable', ...self::IMAGE_RULES],
        ], $this->messages());

        $banner = Banner::create([
            'title' => trim($data['title']),
            'link_url' => $this->link($data['link_url'] ?? null),
            'is_active' => $request->boolean('is_active', true),
            'image_desktop' => $this->storeFile($request->file('image_desktop'), 'desktop'),
            'image_mobile' => $request->hasFile('image_mobile') ? $this->storeFile($request->file('image_mobile'), 'mobile') : null,
            'order_index' => (int) Banner::max('order_index') + 1,
            'created_by' => $request->user()->id,
        ]);

        return response()->json(['data' => $banner, 'message' => 'Banner criado.'], 201);
    }

    public function update(Request $request, Banner $banner): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:160'],
            'link_url' => ['sometimes', 'nullable', 'string', 'max:500', 'regex:#^(https?://|/)#i'],
            'is_active' => ['sometimes', 'boolean'],
            'image_desktop' => ['sometimes', ...self::IMAGE_RULES],
            'image_mobile' => ['sometimes', 'nullable', ...self::IMAGE_RULES],
            'remove_image_mobile' => ['sometimes', 'boolean'],
        ], $this->messages());

        $changes = [];
        $oldFiles = [];

        if (array_key_exists('title', $data)) {
            $changes['title'] = trim($data['title']);
        }
        if (array_key_exists('link_url', $data)) {
            $changes['link_url'] = $this->link($data['link_url']);
        }
        if ($request->has('is_active')) {
            $changes['is_active'] = $request->boolean('is_active');
        }
        if ($request->hasFile('image_desktop')) {
            $oldFiles[] = $banner->image_desktop;
            $changes['image_desktop'] = $this->storeFile($request->file('image_desktop'), 'desktop');
        }
        if ($request->hasFile('image_mobile')) {
            $oldFiles[] = $banner->image_mobile;
            $changes['image_mobile'] = $this->storeFile($request->file('image_mobile'), 'mobile');
        } elseif ($request->boolean('remove_image_mobile')) {
            $oldFiles[] = $banner->image_mobile;
            $changes['image_mobile'] = null;
        }

        $banner->update($changes);
        $this->deleteFiles($oldFiles);

        return response()->json(['data' => $banner->fresh(), 'message' => 'Banner atualizado.']);
    }

    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['uuid', 'exists:banners,id'],
        ]);

        DB::transaction(function () use ($data) {
            foreach (array_values($data['ids']) as $index => $id) {
                Banner::whereKey($id)->update(['order_index' => $index + 1]);
            }
        });

        return response()->json(['message' => 'Ordem atualizada.']);
    }

    public function destroy(Banner $banner): JsonResponse
    {
        $files = [$banner->image_desktop, $banner->image_mobile];
        $banner->delete();
        $this->deleteFiles($files);

        return response()->json(['message' => 'Banner excluído.']);
    }

    private function storeFile(UploadedFile $file, string $variant): string
    {
        $ext = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'jpg');
        $name = now()->format('Ymd').'-'.$variant.'-'.Str::lower(Str::random(10)).'.'.$ext;

        return $file->storeAs('banners', $name, 'uploads');
    }

    private function deleteFiles(array $paths): void
    {
        foreach (array_filter($paths) as $path) {
            Storage::disk('uploads')->delete($path);
        }
    }

    private function link(?string $url): ?string
    {
        $url = trim((string) $url);

        return $url === '' ? null : $url;
    }

    private function messages(): array
    {
        return [
            'image_desktop.required' => 'Envie a imagem de desktop.',
            'image_desktop.max' => 'A imagem de desktop deve ter no máximo 5 MB.',
            'image_mobile.max' => 'A imagem de mobile deve ter no máximo 5 MB.',
            '*.mimes' => 'Use imagens JPG, PNG ou WEBP.',
            'link_url.regex' => 'O link deve começar com http://, https:// ou / (página do próprio site).',
        ];
    }
}
