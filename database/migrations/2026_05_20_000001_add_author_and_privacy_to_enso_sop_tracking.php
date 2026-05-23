<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_sop_tracking', function (Blueprint $table) {
            $table->foreignId('author_id')
                ->nullable()
                ->after('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_sop_tracking_author')
                ->nullOnDelete();

            $table->boolean('is_private')->default(true)->after('notes');
        });
    }

    public function down(): void
    {
        Schema::table('enso_sop_tracking', function (Blueprint $table) {
            $table->dropForeign('fk_enso_sop_tracking_author');
            $table->dropColumn(['author_id', 'is_private']);
        });
    }
};
