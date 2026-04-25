<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_collections_groups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('collection_id')
                ->constrained('enso_collections', 'id', 'fk_enso_collections_groups_collection');
            $table->foreignId('group_id')
                ->constrained('enso_groups', 'id', 'fk_enso_collections_groups_group');
            $table->timestamps(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_collections_groups');
    }
};
