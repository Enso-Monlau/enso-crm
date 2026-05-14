<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('enso_users_collections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('enso_users', 'id', 'fk_enso_users_collections_user');
            $table->foreignId('collection_id')
                ->constrained('enso_collections', 'id', 'fk_enso_users_collections_collection');
            $table->timestamps(0);
            $table->unique(['user_id', 'collection_id'], 'uk_user_id_collection_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_users_collections');
    }
};
