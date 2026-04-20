<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_groups', function (Blueprint $table) {
            if (!Schema::hasColumn('enso_groups', 'deleted_at')) {
                $table->softDeletes('deleted_at', 0);
            }

            if (!Schema::hasColumn('enso_groups', 'teacher_id')) {
                $table->foreignId('teacher_id')->nullable()->constrained('enso_users', 'id')->nullOnDelete();
            }
        });

        if (Schema::hasColumn('enso_groups', '0')) {
            Schema::table('enso_groups', function (Blueprint $table) {
                $table->dropColumn('0');
            });
        }
    }

    public function down(): void
    {
        Schema::table('enso_groups', function (Blueprint $table) {
            $table->dropColumn(['teacher_id']);
        });
    }
};
