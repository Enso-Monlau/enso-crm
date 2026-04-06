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
        Schema::create('enso_roles_assignations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')
                ->constrained('enso_roles', 'id', 'fk_enso_roles_assignation_role');
            $table->foreignId('enso_user_id')
                ->constrained('enso_users', 'id', 'fk_enso_roles_assignation_user');
            $table->timestamps(0);
            $table->unique(['role_io', 'enso_user_id'], 'idx_assignation_user');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_roles_assignations');
    }
};
