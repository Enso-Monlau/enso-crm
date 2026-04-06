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
        Schema::create('enso_slugs_roles', function (Blueprint $table) {
            $table->foreignId('role_id')
                ->constrained('enso_roles', 'id', 'fk_enso_slugs_roles_role');
            $table->foreignId('slug_id')
                ->constrained('enso_slugs', 'id', 'fk_enso_sulgs_roles_slug');
            $table->timestamps(0);
            $table->primary(['role_id', 'slug_id'], 'pk_enso_slug_role');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_slugs_roles');
    }
};
