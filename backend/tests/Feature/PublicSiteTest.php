<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Project;
use App\Models\Suggestion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicSiteTest extends TestCase
{
    use RefreshDatabase;

    private function project(array $attrs = []): Project
    {
        return Project::create($attrs + [
            'title' => 'Praça do Bairro',
            'description' => 'Revitalização completa da praça central.',
            'category' => 'infraestrutura',
            'status' => 'andamento',
            'is_published' => true,
        ]);
    }

    public function test_only_published_non_draft_projects_are_listed(): void
    {
        $this->project();
        $this->project(['title' => 'Rascunho interno', 'status' => 'rascunho']);
        $this->project(['title' => 'Oculto', 'is_published' => false]);

        $this->getJson('/api/projects')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Praça do Bairro');
    }

    public function test_new_suggestion_waits_for_approval(): void
    {
        $this->withHeader('X-Device-Fingerprint', 'device-1')
            ->postJson('/api/suggestions', [
                'title' => 'Mais iluminação',
                'description' => 'Postes apagados na rua principal do bairro.',
                'category' => 'seguranca',
                'is_anonymous' => true,
            ])->assertCreated();

        $this->assertDatabaseHas('suggestions', ['title' => 'Mais iluminação', 'moderation' => 'pendente']);
        $this->getJson('/api/suggestions')->assertJsonCount(0, 'data');

        Suggestion::first()->update(['moderation' => 'aprovada']);
        $this->getJson('/api/suggestions')->assertJsonCount(1, 'data');
    }

    public function test_suggestion_cooldown_per_device(): void
    {
        $payload = [
            'title' => 'Ideia número um',
            'description' => 'Uma descrição com tamanho suficiente.',
            'category' => 'cultura',
            'is_anonymous' => true,
        ];

        $this->withHeader('X-Device-Fingerprint', 'device-2')->postJson('/api/suggestions', $payload)->assertCreated();
        $this->withHeader('X-Device-Fingerprint', 'device-2')->postJson('/api/suggestions', $payload)->assertStatus(429);
    }

    public function test_comment_is_hidden_until_approved(): void
    {
        $project = $this->project();

        $this->postJson('/api/comments', [
            'item_type' => 'project',
            'item_id' => $project->id,
            'content' => 'Apoio totalmente!',
            'author_name' => 'Maria',
        ])->assertCreated();

        $this->getJson("/api/comments/project/{$project->id}")->assertJsonCount(0, 'data');

        Comment::first()->update(['status' => 'aprovado']);
        $this->getJson("/api/comments/project/{$project->id}")
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.author_name', 'Maria');
    }

    public function test_cannot_comment_on_hidden_items(): void
    {
        $draft = $this->project(['status' => 'rascunho']);

        $this->postJson('/api/comments', [
            'item_type' => 'project',
            'item_id' => $draft->id,
            'content' => 'Comentário qualquer',
        ])->assertNotFound();
    }

    public function test_vote_toggle_and_switch(): void
    {
        $project = $this->project();
        $vote = fn ($v) => $this->withHeader('X-Device-Fingerprint', 'voter-1')
            ->postJson('/api/votes', ['item_type' => 'project', 'item_id' => $project->id, 'vote' => $v]);

        $vote('up')->assertJson(['votes_up' => 1, 'votes_down' => 0, 'user_vote' => 'up']);
        $vote('down')->assertJson(['votes_up' => 0, 'votes_down' => 1, 'user_vote' => 'down']);
        $vote('down')->assertJson(['votes_up' => 0, 'votes_down' => 0, 'user_vote' => null]);
    }

    public function test_reports_can_be_sent_but_never_read_publicly(): void
    {
        $this->postJson('/api/reports', [
            'reporter_name' => 'João da Silva',
            'reporter_contact' => '31999990000',
            'category' => 'infraestrutura',
            'title' => 'Buraco na avenida',
            'description' => 'Buraco enorme na avenida principal há semanas.',
        ])->assertCreated()->assertJsonStructure(['protocol']);

        $this->getJson('/api/reports')->assertStatus(405);
        $this->getJson('/api/admin/reports')->assertUnauthorized();
    }
}
