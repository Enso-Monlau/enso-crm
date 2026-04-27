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
        Schema::create('enso_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')
                ->constrained('enso_users', 'id', 'fk_enso_files_owner');
            $table->string('name');
            $table->text('path');
            $table->string('table_name', 100);
            $table->bigInteger('fk_id');
            $table->string('type', 50);
            $table->timestamps(0);
            $table->softDeletes('deleted_at', 0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_files');
    }
};
