<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('enso_roles_ad_group_assignations')) {
            return;
        }

        Schema::create('enso_roles_ad_group_assignations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained('enso_roles', 'id');
            $table->foreignId('ad_group_id')->constrained('ad_groups', 'id');
            $table->timestamps(0);
            $table->unique(['role_id', 'ad_group_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_roles_ad_group_assignations');
    }
};
