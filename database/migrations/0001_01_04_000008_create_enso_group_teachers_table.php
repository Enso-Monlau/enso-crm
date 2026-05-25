<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pivot: un grupo Enso puede tener múltiples docentes/responsables.
 * Reemplaza el campo teacher_id en enso_groups.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_group_teachers', function (Blueprint $table) {
            $table->foreignId('group_id')
                ->constrained('enso_groups', 'id', 'fk_enso_group_teachers_group')
                ->cascadeOnDelete();

            $table->foreignId('teacher_id')
                ->constrained('enso_users', 'id', 'fk_enso_group_teachers_teacher')
                ->cascadeOnDelete();

            $table->primary(['group_id', 'teacher_id']);
            $table->timestamps(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_group_teachers');
    }
};
