<?php

namespace Tests\Feature;

use App\Models\Banner;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BannerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('uploads');
    }

    public function test_team_creates_banner_with_desktop_and_mobile_images(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->post('/api/admin/banners', [
            'title' => 'Sua voz',
            'link_url' => '/forum',
            'is_active' => '1',
            'image_desktop' => UploadedFile::fake()->image('d.jpg', 1920, 1080),
            'image_mobile' => UploadedFile::fake()->image('m.jpg', 800, 924),
        ], ['Accept' => 'application/json'])->assertCreated();

        $banner = Banner::first();
        Storage::disk('uploads')->assertExists([$banner->image_desktop, $banner->image_mobile]);

        $this->getJson('/api/banners')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.image_mobile_url', Storage::disk('uploads')->url($banner->image_mobile));
    }

    public function test_inactive_banners_are_hidden_and_mobile_falls_back_to_desktop(): void
    {
        Banner::create(['title' => 'Ativo', 'image_desktop' => 'banners/a.jpg', 'is_active' => true]);
        Banner::create(['title' => 'Inativo', 'image_desktop' => 'banners/b.jpg', 'is_active' => false]);

        $this->getJson('/api/banners')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.image_mobile_url', Storage::disk('uploads')->url('banners/a.jpg'));
    }

    public function test_replacing_image_deletes_old_file_and_only_admin_deletes(): void
    {
        Storage::disk('uploads')->put('banners/old.jpg', 'x');
        $banner = Banner::create(['title' => 'B', 'image_desktop' => 'banners/old.jpg']);

        Sanctum::actingAs(User::factory()->create());
        $this->post("/api/admin/banners/{$banner->id}", [
            'image_desktop' => UploadedFile::fake()->image('novo.jpg', 1920, 1080),
        ], ['Accept' => 'application/json'])->assertOk();

        Storage::disk('uploads')->assertMissing('banners/old.jpg');
        $this->deleteJson("/api/admin/banners/{$banner->id}")->assertForbidden();

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->deleteJson("/api/admin/banners/{$banner->id}")->assertOk();
        Storage::disk('uploads')->assertMissing($banner->fresh()?->image_desktop ?? 'banners/old.jpg');
        $this->assertDatabaseCount('banners', 0);
    }
}
