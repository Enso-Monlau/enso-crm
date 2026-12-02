<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Los adjuntos de seguimientos se guardaban en el disco 'public'
 * (storage/app/public → /storage/...), accesibles sin autenticación.
 * Esta migración los mueve al disco 'private'. Las rutas relativas
 * (trackings/xxx.pdf) no cambian, así que enso_files no se modifica.
 */
return new class extends Migration
{
    public function up(): void
    {
        $paths = DB::table('enso_files')
            ->where('table_name', 'enso_sop_tracking')
            ->pluck('path');

        foreach ($paths as $path) {
            $this->move('public', 'private', $path);
        }
    }

    public function down(): void
    {
        $paths = DB::table('enso_files')
            ->where('table_name', 'enso_sop_tracking')
            ->pluck('path');

        foreach ($paths as $path) {
            $this->move('private', 'public', $path);
        }
    }

    private function move(string $from, string $to, ?string $path): void
    {
        if (! $path || ! Storage::disk($from)->exists($path) || Storage::disk($to)->exists($path)) {
            return;
        }

        Storage::disk($to)->writeStream($path, Storage::disk($from)->readStream($path));
        Storage::disk($from)->delete($path);
    }
};
