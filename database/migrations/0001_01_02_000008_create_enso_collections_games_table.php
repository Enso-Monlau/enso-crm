<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_collections_games', function (Blueprint $table) {
            $table->id();
            $table->foreignId('collection_id')
                ->constrained('enso_collections', 'id', 'fk_enso_collections_games_collection')
                ->onDelete('cascade');
            $table->foreignId('game_id')
                ->constrained('enso_games', 'id', 'fk_enso_collections_games_game')
                ->onDelete('cascade');
            $table->integer('min_errors')->nullable();
            $table->integer('max_errors')->nullable();
            $table->integer('min_time')->nullable();
            $table->integer('max_time')->nullable();
            $table->timestamps(0);
            $table->unique(['collection_id', 'game_id'], 'uk_collection_id_game_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_collections_games');
    }
};
