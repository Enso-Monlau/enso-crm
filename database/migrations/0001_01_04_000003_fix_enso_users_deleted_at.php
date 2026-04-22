<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // softDeletes(0) crea columna "0" en vez de deleted_at — añadir la correcta
        if (!Schema::hasColumn('enso_users', 'deleted_at')) {
            Schema::table('enso_users', function (Blueprint $table) {
                $table->softDeletes('deleted_at', 0);
            });
        }

        // Eliminar la columna errónea "0" si existe
        if (Schema::hasColumn('enso_users', '0')) {
            Schema::table('enso_users', function (Blueprint $table) {
                $table->dropColumn('0');
            });
        }
    }

    public function down(): void
    {
        Schema::table('enso_users', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });
    }
};
