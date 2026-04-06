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
        Schema::create('enso_tag_relations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tag_id')
                ->constrained('enso_tags', 'id', 'fk_enso_tag_relation_tag');
            $table->string('table_name', 50);
            $table->bigInteger('fk_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_tag_relations');
    }
};
