<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Project;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_returns_token(): void
    {
        User::factory()->admin()->create(['email' => 'priscila@example.com', 'password' => 'segredo123']);

        $this->postJson('/api/admin/login', ['email' => 'priscila@example.com', 'password' => 'errada'])
            ->assertUnprocessable();

        $token = $this->postJson('/api/admin/login', ['email' => 'priscila@example.com', 'password' => 'segredo123'])
            ->assertOk()
            ->json('token');

        $this->withToken($token)->getJson('/api/admin/me')->assertJsonPath('user.is_admin', true);
    }

    public function test_inactive_user_cannot_login(): void
    {
        User::factory()->create(['email' => 'off@example.com', 'password' => 'segredo123', 'is_active' => false]);

        $this->postJson('/api/admin/login', ['email' => 'off@example.com', 'password' => 'segredo123'])
            ->assertUnprocessable();
    }

    public function test_team_creates_and_publishes_project(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $id = $this->postJson('/api/admin/projects', [
            'title' => 'Escola em tempo integral',
            'description' => 'Projeto de lei para ampliar o tempo integral.',
            'category' => 'educacao',
            'status' => 'rascunho',
            'official_url' => 'https://camara.example.gov.br/proposicoes/123',
        ])->assertCreated()->json('data.id');

        $this->getJson('/api/projects')->assertJsonCount(0, 'data');

        $this->putJson("/api/admin/projects/{$id}", ['status' => 'andamento', 'is_published' => true])->assertOk();

        $this->getJson('/api/projects')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.official_url', 'https://camara.example.gov.br/proposicoes/123');

        $this->putJson("/api/admin/projects/{$id}", ['official_url' => 'camara sem http'])->assertUnprocessable();
    }

    public function test_comment_moderation_updates_counter(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $project = Project::create([
            'title' => 'Ciclovia', 'description' => 'Ciclovia ligando os bairros.',
            'category' => 'transporte', 'status' => 'andamento', 'is_published' => true,
        ]);
        $comment = Comment::create([
            'item_type' => 'project', 'item_id' => $project->id, 'content' => 'Ótima ideia', 'status' => 'pendente',
        ]);

        $this->getJson('/api/admin/comments')->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.item_title', 'Ciclovia');

        $this->postJson('/api/admin/comments/moderate', ['ids' => [$comment->id], 'status' => 'aprovado'])->assertOk();

        $this->assertSame(1, $project->fresh()->comments_count);
    }

    public function test_team_without_permission_cannot_see_reports(): void
    {
        Report::create([
            'protocol' => 'DEN-2026-00001', 'reporter_name' => 'Ana', 'reporter_contact' => 'ana@ex.com',
            'category' => 'outro', 'title' => 'Teste', 'description' => 'Descrição longa o suficiente.',
        ]);

        Sanctum::actingAs(User::factory()->create(['can_view_reports' => false]));
        $this->getJson('/api/admin/reports')->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['can_view_reports' => true]));
        $this->getJson('/api/admin/reports?status=todas')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_only_admin_deletes_and_manages_team(): void
    {
        $project = Project::create([
            'title' => 'Projeto X', 'description' => 'Descrição do projeto X.', 'category' => 'social',
        ]);

        Sanctum::actingAs(User::factory()->create());
        $this->deleteJson("/api/admin/projects/{$project->id}")->assertForbidden();
        $this->getJson('/api/admin/users')->assertForbidden();

        Sanctum::actingAs(User::factory()->admin()->create());
        $this->deleteJson("/api/admin/projects/{$project->id}")->assertOk();
        $this->postJson('/api/admin/users', [
            'name' => 'Assessor', 'email' => 'assessor@example.com', 'password' => 'senhaforte1', 'role' => 'equipe',
        ])->assertCreated();
    }
}
