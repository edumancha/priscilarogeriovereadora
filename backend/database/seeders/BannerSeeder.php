<?php

namespace Database\Seeders;

use App\Models\Banner;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Cadastra o primeiro banner da Home ("Sua voz transforma ideias em ações").
 * Não duplica: se já existir um banner com o mesmo título, não faz nada.
 *
 *   php artisan db:seed --class=BannerSeeder
 */
class BannerSeeder extends Seeder
{
    public function run(): void
    {
        $title = 'Sua voz transforma ideias em ações';

        if (Banner::where('title', $title)->exists()) {
            $this->command?->info('Banner inicial já existe; nada alterado.');

            return;
        }

        $disk = Storage::disk('uploads');
        $files = [];

        foreach (['desktop', 'mobile'] as $variant) {
            $source = database_path("seeders/banners/banner-01-{$variant}.jpg");
            $target = "banners/banner-01-{$variant}.jpg";
            $disk->put($target, file_get_contents($source));
            $files[$variant] = $target;
        }

        Banner::create([
            'title' => $title,
            'link_url' => '/forum',
            'image_desktop' => $files['desktop'],
            'image_mobile' => $files['mobile'],
            'is_active' => true,
            'order_index' => 1,
        ]);

        $this->command?->info('Banner inicial cadastrado.');
    }
}
