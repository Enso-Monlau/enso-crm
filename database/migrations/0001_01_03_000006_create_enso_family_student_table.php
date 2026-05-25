<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_family_student', function (Blueprint $table) {
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_family_student_student');
            $table->foreignId('family_id')
                ->constrained('enso_users', 'id', 'fk_enso_family_student_family');
            $table->foreignId('relationship_type_id')
                ->constrained('enso_relation_types', 'id', 'fk_enso_family_student_relation');
            $table->timestamps(0);
            $table->primary(['student_id', 'family_id'], 'pk_enso_family_student');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_family_student');
    }
};
