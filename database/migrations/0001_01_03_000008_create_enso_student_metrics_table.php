<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_student_metrics', function (Blueprint $table) {
            $table->foreignId('student_id')
                ->primary()
                ->constrained('enso_users', 'id', 'fk_enso_student_metrics_student');
            $table->string('risk_level', 10);
            $table->timestamp('last_computed', 0);
        });

        DB::statement("ALTER TABLE enso_student_metrics ADD CONSTRAINT chk_risk_level_values CHECK (risk_level IN ('low', 'medium', 'high'))");

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_student_metrics');
    }
};
