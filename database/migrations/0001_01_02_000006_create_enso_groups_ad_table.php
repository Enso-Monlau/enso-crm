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
        Schema::create('enso_groups_ad', function (Blueprint $table) {
            $table->foreignId('enso_group_id')
                ->constrained('enso_groups', 'id', 'fk_enso_groups_ad_ensogroup');
            $table->foreignId('ad_group_id')
                ->constrained('ad_groups', 'id', 'fk_enso_groups_ad_adgroup');
            $table->timestamps(0);
            $table->primary(['enso_group_id', 'ad_group_id'], 'pk_enso_groups_ad');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_groups_ad');
    }
};
