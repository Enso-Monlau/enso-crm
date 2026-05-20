<?php

namespace App\Http\Controllers\Admin;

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
        return "/admin/users/{$studentId}/report";
    }

    public function show(string $studentId)
    {
        return Inertia::render('Admin/Directory/StudentReport', [
            'student'      => $this->reportStudentData($studentId),
            'trackings'    => $this->reportTrackings($studentId),
            'insights'    => $this->reportInsights($studentId),
            'gameSessions' => $this->reportGameSessions($studentId),
            'canEdit'      => true,
            'backUrl'      => '/admin/users',
        ]);
    }

    public function createTracking(string $studentId)
    {
        return Inertia::render('Admin/Directory/TrackingCreate', [
            'student' => $this->reportStudentData($studentId),
        ]);
    }

    public function storeTracking(Request $request, string $studentId)
    {
        $data = $request->validate([
            'notes' => 'required|string|max:5000',
            'file'  => 'nullable|file|mimes:pdf|max:10240',
        ]);

        $tracking = EnsoSopTracking::create([
            'student_id'    => $studentId,
            'tracking_date' => now(),
            'notes'         => $data['notes'],
        ]);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $path = $file->store('trackings', 'public');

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

        $data = $request->validate([
            'notes'           => 'required|string|max:5000',
            'file'            => 'nullable|file|mimes:pdf|max:10240',
            'remove_file_ids' => 'nullable|string',
        ]);

        $tracking->update(['notes' => $data['notes']]);

        if (!empty($data['remove_file_ids'])) {
            $ids = json_decode($data['remove_file_ids'], true) ?? [];
            EnsoFile::where('table_name', 'enso_sop_tracking')
                ->where('fk_id', $tracking->id)
                ->whereIn('id', $ids)
                ->delete();
        }

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $path = $file->store('trackings', 'public');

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
        $tracking->delete();

        return redirect()->back();
    }

    public function destroyFile(string $studentId, string $trackingId, string $fileId)
    {
        EnsoSopTracking::where('student_id', $studentId)->findOrFail($trackingId);

        $file = EnsoFile::where('table_name', 'enso_sop_tracking')
            ->where('fk_id', $trackingId)
            ->findOrFail($fileId);

        $file->delete();

        return redirect()->back();
    }
}
