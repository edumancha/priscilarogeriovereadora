<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suggestions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('title', 200);
            $table->text('description');
            $table->string('category', 40);
            $table->string('neighborhood', 120)->nullable();
            $table->string('author_name', 120)->nullable();
            $table->boolean('is_anonymous')->default(true);
            // Moderação: pendente | aprovada | rejeitada
            $table->string('moderation', 20)->default('pendente');
            $table->timestamp('moderated_at')->nullable();
            $table->foreignId('moderated_by')->nullable()->constrained('users')->nullOnDelete();
            // Andamento público: recebida | em_analise | encaminhada | em_andamento | concluida | nao_viavel
            $table->string('status', 20)->default('recebida');
            $table->text('admin_response')->nullable();
            $table->timestamp('status_updated_at')->nullable();
            $table->unsignedInteger('votes_up')->default(0);
            $table->unsignedInteger('votes_down')->default(0);
            $table->unsignedInteger('comments_count')->default(0);
            // Hashes (LGPD): servem só para anti-spam, não identificam a pessoa
            $table->string('device_hash', 64)->nullable()->index();
            $table->string('ip_hash', 64)->nullable()->index();
            $table->timestamps();

            $table->index(['moderation', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('suggestions');
    }
};
