<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('enso_user_ad_groups')) {
            return;
        }

        Schema::create('enso_user_ad_groups', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained('enso_users', 'id');
            $table->foreignId('ad_group_id')->constrained('ad_groups', 'id');
            $table->primary(['user_id', 'ad_group_id']);
            $table->timestamps(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_user_ad_groups');
    }
};
