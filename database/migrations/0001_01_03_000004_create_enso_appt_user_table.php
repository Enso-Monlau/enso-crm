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
        Schema::create('enso_appt_user', function (Blueprint $table) {
            $table->foreignId('appt_id')
                ->constrained('enso_appointments', 'id', 'fk_enso_appt_user_appt')
                ->cascadeOnDelete();
            $table->foreignId('user_id')
                ->constrained('enso_users', 'id', 'fk_enso_appt_user_user')
                ->cascadeOnDelete();
            $table->primary(['appt_id', 'user_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_appt_user');
    }
};
