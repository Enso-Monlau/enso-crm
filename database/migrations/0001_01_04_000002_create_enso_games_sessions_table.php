<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_games_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('collection_game_id')
                ->constrained('enso_collections_games', 'id', 'fk_enso_games_sessions_collection');
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_games_sessions_student');
            $table->json('data');
            $table->boolean('is_valid')->default(true);
            $table->timestamp('played_at', 0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_users_games');
    }
};
