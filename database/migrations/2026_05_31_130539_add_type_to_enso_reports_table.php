<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('enso_reports', function (Blueprint $table) {
            $table->string('type')->default('standard')->after('audience');
        });
    }

    public function down(): void
    {
        Schema::table('enso_reports', function (Blueprint $table) {
            $table->dropColumn('type');
        });
    }
};
