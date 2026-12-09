<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            // Protocolo informado ao cidadão (ex.: DEN-2026-00042)
            $table->string('protocol', 20)->unique();
            $table->string('reporter_name', 120);
            $table->string('reporter_contact', 160);
            $table->string('category', 40);
            $table->string('title', 200);
            $table->text('description');
            $table->string('location', 200)->nullable();
            $table->string('neighborhood', 120)->nullable();
            // pending | in_review | resolved | archived
            $table->string('status', 20)->default('pending');
            // low | medium | high | urgent
            $table->string('priority', 10)->default('medium');
            $table->text('internal_notes')->nullable();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamps();

            $table->index(['status', 'priority', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
