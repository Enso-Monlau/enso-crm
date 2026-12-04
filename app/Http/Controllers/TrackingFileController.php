<?php

namespace App\Http\Controllers;

use App\Models\EnsoFile;
use App\Models\EnsoSopTracking;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Descarga de archivos adjuntos a seguimientos (enso_sop_tracking).
 *
 * Los adjuntos contienen información sensible de alumnado menor, así que:
 *  - la ruta solo es accesible para SOP y profesorado (middleware role:sop,teacher);
 *  - un seguimiento privado solo lo puede descargar su autor (misma regla que
 *    LoadsStudentReport::reportTrackings());
 *  - los archivos viven en el disco 'private', nunca bajo /storage público.
 */
class TrackingFileController extends Controller
{
    public function download(string $fileId): StreamedResponse
    {
        $file = EnsoFile::where('table_name', 'enso_sop_tracking')->findOrFail($fileId);

        $tracking = EnsoSopTracking::with('ensoUser')->findOrFail($file->fk_id);

        $isOwnTracking = $tracking->author_id === null
            || (int) $tracking->author_id === (int) Auth::id();

        abort_if($tracking->is_private && ! $isOwnTracking, 403);

        // El profesorado solo descarga adjuntos de alumnado de sus grupos
        if (Auth::user()->activeRole()?->name === 'teacher') {
            $inMyGroups = DB::table('enso_users_groups')
                ->where('user_id', $tracking->student_id)
                ->whereIn('group_id', DB::table('enso_group_teachers')->where('teacher_id', Auth::id())->select('group_id'))
                ->exists();

            abort_unless($inMyGroups, 403);
        }

        $disk = self::diskContaining($file->path);
        abort_if($disk === null, 404);

        $ext     = pathinfo($file->name, PATHINFO_EXTENSION);
        $date    = $tracking->tracking_date?->format('Y-m-d') ?? '';
        $student = $tracking->ensoUser?->fullName() ?? '';
        $title   = trim("Seguimiento {$date} - {$student}") ?: $file->name;

        return Storage::disk($disk)->response($file->path, "{$title}.{$ext}");
    }

    /**
     * Archivos subidos antes de la migración pueden seguir en el disco público
     * si aún no se ha ejecutado move_tracking_files_to_private_disk.
     */
    private static function diskContaining(string $path): ?string
    {
        foreach (['private', 'public'] as $disk) {
            if (Storage::disk($disk)->exists($path)) {
                return $disk;
            }
        }

        return null;
    }
}
