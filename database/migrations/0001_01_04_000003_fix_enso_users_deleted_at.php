<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasColumn('enso_users', 'deleted_at')) {
            Schema::table('enso_users', function (Blueprint $table) {
                $table->softDeletes('deleted_at', 0);
            });
        }

        if (Schema::hasColumn('enso_users', '0')) {
            Schema::table('enso_users', function (Blueprint $table) {
                $table->dropColumn('0');
            });
        }
    }

    public function down(): void {}
};
