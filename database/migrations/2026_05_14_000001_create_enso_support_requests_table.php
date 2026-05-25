<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_support_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_sr_student');
            $table->foreignId('sop_id')
                ->nullable()
                ->constrained('enso_users', 'id', 'fk_enso_sr_sop')
                ->nullOnDelete();
            $table->string('requested_by', 10);
            $table->string('status', 20)->default('pending_family');
            $table->timestamps(0);
        });

        DB::statement("ALTER TABLE enso_support_requests ADD CONSTRAINT chk_sr_requested_by CHECK (requested_by IN ('student', 'sop', 'family'))");
        DB::statement("ALTER TABLE enso_support_requests ADD CONSTRAINT chk_sr_status CHECK (status IN ('pending_family', 'approved', 'rejected', 'closed'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_support_requests');
    }
};
