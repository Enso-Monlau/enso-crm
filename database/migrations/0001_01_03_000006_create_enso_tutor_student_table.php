<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_tutor_student', function (Blueprint $table) {
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_tutor_student_student');
            $table->foreignId('tutor_id')
                ->constrained('enso_users', 'id', 'fk_enso_tutor_student_tutor');
            $table->foreignId('relationship_type_id')
                ->constrained('enso_relation_types', 'id', 'fk_enso_tutor_student_relation');
            $table->timestamps(0);
            $table->primary(['student_id', 'tutor_id'], 'pk_enso_tutor_student');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_tutor_student');
    }
};
