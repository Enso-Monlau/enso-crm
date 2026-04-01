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
        Schema::create('enso_users_games', function (Blueprint $table) {
            $table->foreignId('game_id')
                ->constrained('enso_collections_games', 'id', 'fk_enso_users_games_collection')
                ->onDelete('cascade');
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_users_games_student')
                ->onDelete('cascade');
            $table->integer('num_errors');
            $table->integer('duration');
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
