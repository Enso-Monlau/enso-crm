<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_appointments', function (Blueprint $table) {
            $table->id();
            $table->string('title', 255)->nullable();
            $table->text('observations')->nullable();
            $table->timestamp('start_time', 0)->nullable();
            $table->timestamp('end_time', 0)->nullable();
            $table->string('location')->nullable();
            $table->text('outlook_event_id')->nullable();
            $table->foreignId('student_id')->nullable()->constrained('enso_users', 'id', 'fk_enso_appt_student')->nullOnDelete();
            $table->foreignId('sop_id')->nullable()->constrained('enso_users', 'id', 'fk_enso_appt_sop')->nullOnDelete();
            $table->string('status', 20)->default('approved');
            $table->timestamps(0);
        });

        DB::statement("ALTER TABLE enso_appointments ADD CONSTRAINT chk_appt_location_values CHECK (location IN ('online', 'onsite'))");
        DB::statement("ALTER TABLE enso_appointments ADD CONSTRAINT chk_appt_status_values CHECK (status IN ('pending_tutor', 'pending_sop', 'approved', 'rejected'))");

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_appointments');
    }
};
