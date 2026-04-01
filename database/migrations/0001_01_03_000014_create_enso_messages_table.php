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
        Schema::create('enso_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sender_id')
                ->constrained('enso_users');
            $table->text('subject');
            $table->text('body');
            $table->timestamp('sent_at', 0);
            $table->softDeletes(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_messages');
    }
};
