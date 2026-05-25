<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_sop_referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')
                ->constrained('enso_users', 'id', 'fk_enso_sop_ref_teacher');
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_sop_ref_student');
            $table->string('type', 15)->default('general');
            $table->string('urgency', 10)->default('normal');
            $table->text('reason');
            $table->string('status', 15)->default('pending');
            $table->string('sender_role', 10)->default('teacher');
            $table->timestamps(0);
        });

        DB::statement("ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_type        CHECK (type        IN ('chat', 'appointment', 'general'))");
        DB::statement("ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_urgency     CHECK (urgency     IN ('normal', 'high'))");
        DB::statement("ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_status      CHECK (status      IN ('pending', 'pending_family', 'resolved', 'dismissed'))");
        DB::statement("ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_sender_role CHECK (sender_role IN ('teacher', 'family', 'student'))");

        // Existing tables:
        // ALTER TABLE enso_sop_referrals ADD COLUMN IF NOT EXISTS sender_role VARCHAR(10) NOT NULL DEFAULT 'teacher';
        // ALTER TABLE enso_sop_referrals DROP CONSTRAINT IF EXISTS chk_sop_ref_sender_role;
        // ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_sender_role CHECK (sender_role IN ('teacher', 'family', 'student'));
        // ALTER TABLE enso_sop_referrals DROP CONSTRAINT IF EXISTS chk_sop_ref_status;
        // ALTER TABLE enso_sop_referrals ADD CONSTRAINT chk_sop_ref_status CHECK (status IN ('pending', 'pending_family', 'resolved', 'dismissed'));
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_sop_referrals');
    }
};
