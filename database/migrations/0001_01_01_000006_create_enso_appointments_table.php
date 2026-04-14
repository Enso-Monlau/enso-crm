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
        Schema::create('enso_appointments', function (Blueprint $table) {
            $table->id();
            $table->string('title', 50);
            $table->timestamp('start_time', 0);
            $table->timestamp('end_time', 0);
            $table->text('outlook_event_id')->nullable();
            $table->timestamps(0);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_appointments');
    }
};
