<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_games_sessions', function (Blueprint $table) {
            $table->boolean('is_valid')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('enso_games_sessions', function (Blueprint $table) {
            $table->boolean('is_valid')->nullable(false)->change();
        });
    }
};
