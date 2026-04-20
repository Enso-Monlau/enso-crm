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
        Schema::create('enso_student_moods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')
                ->constrained('enso_users', 'id', 'fk_enso_student_moods_student');
            $table->string('mood', 10);
            $table->date('date');
            $table->timestamps();
        });
        DB::statement("ALTER TABLE enso_student_moods ADD CONSTRAINT chk_student_mood_values CHECK (mood IN ('bad', 'regular', 'good', 'great'))");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_student_moods');
    }
};
