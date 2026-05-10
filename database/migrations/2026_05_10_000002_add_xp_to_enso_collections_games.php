<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_collections_games', function (Blueprint $table) {
            // XP que gana el alumno al completar este juego en esta colección
            $table->integer('xp')->nullable()->after('max_time');
        });

        // Nota sobre unidades:
        // min_time y max_time se almacenan en SEGUNDOS.
        // El SOP los define en el CollectionForm y el juego los recibe en segundos.
        // Si el componente del juego necesita ms, multiplica ×1000 internamente.
    }

    public function down(): void
    {
        Schema::table('enso_collections_games', function (Blueprint $table) {
            $table->dropColumn('xp');
        });
    }
};
