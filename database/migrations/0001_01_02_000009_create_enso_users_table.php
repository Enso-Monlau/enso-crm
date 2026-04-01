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
        Schema::create('enso_users', function (Blueprint $table) {
            $table->id();
            $table->bigInteger('external_user_id')->nullable();
            $table->foreignId('role_id')
                ->constrained('enso_roles', 'id', 'fk_enso_users_role');
            $table->string('source');
            $table->text('email')->nullable();
            $table->string('password')->nullable();
            $table->string('name', 50)->nullable();
            $table->string('last_name_1', 50)->nullable();
            $table->string('last_name_2', 50)->nullable();
            $table->date('birthdate')->nullable();
            $table->text('dni')->nullable()->unique('uk_enso_users_dni');
            $table->timestamps(0);
            $table->softDeletes(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_users');
    }
};
