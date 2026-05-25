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
        Schema::create('enso_users_groups', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->constrained('enso_users', 'id', 'fk_enso_users_groups_user');
            $table->foreignId('group_id')
                ->constrained('enso_groups', 'id', 'fk_enso_users_groups_group');
            $table->string('source', 10)->default('direct');
            $table->timestamps(0);
            $table->primary(['user_id', 'group_id'], 'pk_enso_user_group');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_users_groups');
    }
};
