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
        Schema::create('enso_games', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique('uk_enso_games_name');
            $table->text('description');
            $table->foreignId('category_id')
                ->constrained('enso_game_categories', 'id', 'fk_enso_games_category');
            $table->text('path');
            $table->string('slug')->unique('uk_enso_games_slug');
            $table->string('icon', 50)->nullable();
            $table->string('color', 7)->nullable()->default('#00519f');
            $table->timestamps(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_games');
    }
};
