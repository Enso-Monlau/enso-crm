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
        Schema::create('enso_sop_tracking', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')
                ->constrained('enso_users');
            $table->timestamp('tracking_date', 0);
            $table->text('notes')->nullable();
            $table->timestamps(0);
            $table->softDeletes(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_sop_tracking');
    }
};
