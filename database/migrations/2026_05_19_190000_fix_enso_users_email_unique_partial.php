<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Converts the full unique constraint on enso_users.email to a partial unique
 * index that only applies to non-deleted rows (deleted_at IS NULL).
 *
 * This allows soft-deleted users to be recreated with the same email address.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Drop the existing full unique constraint
        DB::statement('ALTER TABLE enso_users DROP CONSTRAINT IF EXISTS uk_enso_users_email');
        DB::statement('DROP INDEX IF EXISTS uk_enso_users_email');

        // Create a partial unique index: unique only among non-deleted rows
        DB::statement(
            'CREATE UNIQUE INDEX uk_enso_users_email_active ON enso_users (email) WHERE deleted_at IS NULL'
        );
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS uk_enso_users_email_active');
        DB::statement('ALTER TABLE enso_users ADD CONSTRAINT uk_enso_users_email UNIQUE (email)');
    }
};
