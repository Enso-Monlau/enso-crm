<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('enso_reports', function (Blueprint $table) {
            $table->id();
            
            $table->unsignedBigInteger('student_id');
            $table->foreign('student_id')->references('id')->on('enso_users')->onDelete('cascade');

            $table->unsignedBigInteger('generated_by');
            $table->foreign('generated_by')->references('id')->on('enso_users')->onDelete('cascade');
            $table->string('mode')->default('snapshot');

            $table->string('audience')->default('sop');
            $table->text('content');
            $table->string('pdf_path')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('enso_reports');
    }
};
