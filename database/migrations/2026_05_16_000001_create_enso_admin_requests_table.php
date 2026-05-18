<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('enso_admin_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sender_id')
                ->constrained('enso_users', 'id', 'fk_enso_admin_requests_sender');
            $table->string('type', 30);
            $table->string('subject', 200);
            $table->text('body');
            $table->string('status', 20)->default('pending');
            $table->timestamps(0);
        });

        DB::statement("ALTER TABLE enso_admin_requests ADD CONSTRAINT chk_admin_req_type CHECK (type IN ('suggestion', 'create_user', 'modify_role', 'other'))");
        DB::statement("ALTER TABLE enso_admin_requests ADD CONSTRAINT chk_admin_req_status CHECK (status IN ('pending', 'resolved', 'dismissed'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_admin_requests');
    }
};
