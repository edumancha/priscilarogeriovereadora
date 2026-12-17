<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('title', 200);
            $table->text('description');
            $table->string('category', 40);
            $table->string('area', 160)->nullable();
            // rascunho | andamento | concluido
            $table->string('status', 20)->default('rascunho');
            $table->boolean('is_published')->default(false);
            $table->boolean('allow_votes')->default(true);
            $table->boolean('allow_comments')->default(true);
            $table->integer('order_index')->default(0);
            $table->unsignedInteger('votes_up')->default(0);
            $table->unsignedInteger('votes_down')->default(0);
            $table->unsignedInteger('comments_count')->default(0);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['is_published', 'status', 'order_index']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
