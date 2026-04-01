<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('enso_collections_courses', function (Blueprint $table) {
            $table->unsignedBigInteger('collection_id');
            $table->unsignedBigInteger('course_id');
            $table->foreign('collection_id', 'fk_collections_courses_collection')
                ->references('id')
                ->on('enso_collections')
                ->onDelete('cascade');
            $table->foreign('course_id', 'fk_collections_courses_course')
                ->references('id')
                ->on('courses')
                ->onDelete('cascade');
            $table->primary(['collection_id', 'course_id'], 'pk_enso_collections_courses');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('enso_collections_courses');
    }
};
