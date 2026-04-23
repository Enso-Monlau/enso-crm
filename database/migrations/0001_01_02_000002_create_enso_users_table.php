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
            Schema::create('enso_users', function (Blueprint $table) {
                $table->id();
                $table->bigInteger('external_user_id')->nullable();
                $table->enum('source', ['local', 'ad']);
                $table->text('email')->unique('uk_enso_users_email')->nullable();
                $table->string('password')->nullable();
                $table->string('name', 50)->nullable();
                $table->string('last_name_1', 50)->nullable();
                $table->string('last_name_2', 50)->nullable();
                $table->text('phone_number')->nullable();
                $table->text('dni')->nullable()->unique('uk_enso_users_dni');
                $table->timestamps(0);
                $table->softDeletes('deleted_at', 0);
            });
        }

        /**
         * Reverse the migrations.
         */
        public function down(): void
        {
            Schema::dropIfExists('enso_users');
        }
    };
