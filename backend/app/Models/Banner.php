<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Banner extends Model
{
    use HasUuids;

    protected $fillable = [
        'title', 'link_url', 'image_desktop', 'image_mobile', 'is_active', 'order_index', 'created_by',
    ];

    protected $appends = ['image_desktop_url', 'image_mobile_url'];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'order_index' => 'integer',
        ];
    }

    public function getImageDesktopUrlAttribute(): ?string
    {
        return $this->image_desktop ? Storage::disk('uploads')->url($this->image_desktop) : null;
    }

    public function getImageMobileUrlAttribute(): ?string
    {
        return $this->image_mobile ? Storage::disk('uploads')->url($this->image_mobile) : null;
    }

    public function toPublicArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'link_url' => $this->link_url,
            'image_desktop_url' => $this->image_desktop_url,
            // Sem imagem mobile, o site usa a de desktop também no celular
            'image_mobile_url' => $this->image_mobile_url ?? $this->image_desktop_url,
        ];
    }
}
