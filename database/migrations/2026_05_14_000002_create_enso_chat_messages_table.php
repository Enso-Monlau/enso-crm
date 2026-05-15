<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_chat_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('support_request_id')
                ->constrained('enso_support_requests', 'id', 'fk_enso_cm_sr')
                ->cascadeOnDelete();
            $table->foreignId('sender_id')
                ->constrained('enso_users', 'id', 'fk_enso_cm_sender');
            $table->text('content');
            $table->timestamp('sent_at', 0)->useCurrent();
            $table->softDeletes('deleted_at', 0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_chat_messages');
    }
};
