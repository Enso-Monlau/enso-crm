<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Drop the enum constraint so location becomes free-text
        DB::statement('ALTER TABLE enso_appointments DROP CONSTRAINT IF EXISTS chk_appt_location_values');

        Schema::table('enso_appointments', function (Blueprint $table) {
            $table->boolean('is_online')->default(false)->after('location');
            $table->text('meeting_link')->nullable()->after('is_online');
        });
    }

    public function down(): void
    {
        Schema::table('enso_appointments', function (Blueprint $table) {
            $table->dropColumn(['is_online', 'meeting_link']);
        });

        DB::statement("ALTER TABLE enso_appointments ADD CONSTRAINT chk_appt_location_values CHECK (location IN ('online', 'onsite'))");
    }
};
