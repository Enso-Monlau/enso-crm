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
            $table->text('path');
            $table->text('slug');
            $table->boolean('is_valid');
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
