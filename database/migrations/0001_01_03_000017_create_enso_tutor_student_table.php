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
                ->constrained('enso_users');
            $table->foreignId('tutor_id')
                ->constrained('enso_users');
            $table->foreignId('relationship_type_id')
                ->constrained('enso_relation_types');
            $table->timestamps(0);
            $table->primary(['student_id', 'tutor_id']);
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
