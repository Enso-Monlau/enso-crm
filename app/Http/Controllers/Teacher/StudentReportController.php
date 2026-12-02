<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Concerns\LoadsStudentReport;
use App\Models\EnsoFile;
use App\Models\EnsoSopTracking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class StudentReportController extends Controller
{
    use LoadsStudentReport;

    private function reportUrl(string $studentId): string
    {
        return "/teacher/students/{$studentId}/report";
    }

    public function show(string $studentId)
    {
        return Inertia::render('Teacher/MyClass/StudentReport', [
            'student'            => $this->reportStudentData($studentId),
            'trackings'          => $this->reportTrackings($studentId),
            'gameSessions'       => $this->reportGameSessions($studentId),
            'insights'           => $this->reportInsights($studentId),
            'canEdit'              => false,
            'canManageTrackings'   => true,
            'canManageCollections' => false,
            'canReferral'          => true,
            'academicTeachers'     => $this->reportAcademicTeachers($studentId),
            'studentGroups'        => $this->reportStudentGroups($studentId),
            'backUrl'              => '/teacher/students',
        ]);
    }

    public function createTracking(string $studentId)
    {
        return Inertia::render('Teacher/MyClass/TrackingCreate', [
            'student' => $this->reportStudentData($studentId),
        ]);
    }

    public function storeTracking(Request $request, string $studentId)
    {
        $data = $request->validate([
            'notes'      => 'required|string|max:5000',
            'file'       => 'nullable|file|mimes:pdf|max:10240',
            'is_private' => 'nullable',
        ]);

        $tracking = EnsoSopTracking::create([
            'student_id'    => $studentId,
            'author_id'     => Auth::id(),
            'tracking_date' => now(),
            'notes'         => $data['notes'],
            'is_private'    => $request->boolean('is_private', true),
        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $path = $file->store('trackings', 'private');

            EnsoFile::create([
                'owner_id'   => Auth::id(),
                'name'       => $file->getClientOriginalName(),
                'path'       => $path,
                'table_name' => 'enso_sop_tracking',
                'fk_id'      => $tracking->id,
                'type'       => 'pdf',
            ]);
        }

        return redirect($this->reportUrl($studentId));
    }

    public function updateTracking(Request $request, string $studentId, string $trackingId)
    {
        $tracking = EnsoSopTracking::where('student_id', $studentId)->findOrFail($trackingId);

        if ((int) $tracking->author_id !== (int) Auth::id()) {
            abort(403, 'Solo puedes editar tus propios seguimientos.');
        }

        $data = $request->validate([
            'notes'           => 'required|string|max:5000',
            'file'            => 'nullable|file|mimes:pdf|max:10240',
            'remove_file_ids' => 'nullable|string',
            'is_private'      => 'nullable',
        ]);

        $tracking->update([
            'notes'      => $data['notes'],
            'is_private' => $request->boolean('is_private', (bool) $tracking->is_private),
        ]);

        if (!empty($data['remove_file_ids'])) {
            $ids = json_decode($data['remove_file_ids'], true) ?? [];
            EnsoFile::where('table_name', 'enso_sop_tracking')
                ->where('fk_id', $tracking->id)
                ->whereIn('id', $ids)
                ->delete();
        }

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $path = $file->store('trackings', 'private');

            EnsoFile::create([
                'owner_id'   => Auth::id(),
                'name'       => $file->getClientOriginalName(),
                'path'       => $path,
                'table_name' => 'enso_sop_tracking',
                'fk_id'      => $tracking->id,
                'type'       => 'pdf',
            ]);
        }

        return redirect()->back();
    }

    public function destroyTracking(string $studentId, string $trackingId)
    {
        $tracking = EnsoSopTracking::where('student_id', $studentId)->findOrFail($trackingId);

        if ((int) $tracking->author_id !== (int) Auth::id()) {
            abort(403, 'Solo puedes eliminar tus propios seguimientos.');
        }

        $tracking->delete();

        return redirect()->back();
    }

    public function destroyFile(string $studentId, string $trackingId, string $fileId)
    {
        $tracking = EnsoSopTracking::where('student_id', $studentId)->findOrFail($trackingId);

        if ((int) $tracking->author_id !== (int) Auth::id()) {
            abort(403, 'Solo puedes eliminar archivos de tus propios seguimientos.');
        }

        $file = EnsoFile::where('table_name', 'enso_sop_tracking')
            ->where('fk_id', $trackingId)
            ->findOrFail($fileId);

        $file->delete();

        return redirect()->back();
    }
}
