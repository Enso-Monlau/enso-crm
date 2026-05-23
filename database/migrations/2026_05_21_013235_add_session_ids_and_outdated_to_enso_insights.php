<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_insights', function (Blueprint $table) {
            $table->json('session_ids')->nullable()->after('session_id');
            $table->boolean('is_outdated')->default(false)->after('session_ids');
        });
    }

    public function down(): void
    {
        Schema::table('enso_insights', function (Blueprint $table) {
            $table->dropColumn(['session_ids', 'is_outdated']);
        });
    }
};
