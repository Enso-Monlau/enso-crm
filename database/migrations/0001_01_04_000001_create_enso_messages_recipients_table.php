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
        Schema::create('enso_messages_recipients', function (Blueprint $table) {
            $table->foreignId('recipient_id')
                ->constrained('enso_users', 'id', 'fk_enso_mssg_rcp_recipient');
            $table->foreignId('message_id')
                ->constrained('enso_messages', 'id', 'fk_enso_mssg_rcp_message');
            $table->foreignId('recipient_type_id')
                ->constrained('enso_recipient_types', 'id', 'fk_enso_mssg_rcp_recipient_type');
            $table->primary(['recipient_id', 'message_id', 'recipient_type_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_messages_recipients');
    }
};
