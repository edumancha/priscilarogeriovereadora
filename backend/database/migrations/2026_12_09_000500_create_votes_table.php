<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('votes', function (Blueprint $table) {
            $table->id();
            $table->string('item_type', 20);
            $table->uuid('item_id');
            // up | down
            $table->string('vote', 4);
            $table->string('voter_hash', 64);
            $table->string('ip_hash', 64)->nullable()->index();
            $table->timestamps();

            // 1 voto por item por dispositivo (pode trocar ou retirar)
            $table->unique(['item_type', 'item_id', 'voter_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('votes');
    }
};
