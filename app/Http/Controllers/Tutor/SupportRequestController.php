<?php

namespace App\Http\Controllers\Tutor;

use App\Events\SupportRequestUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoSupportRequest;
use Illuminate\Support\Facades\Auth;

class SupportRequestController extends Controller
{
    public function approve(string $id)
    {
        $tutor   = Auth::user();
        $request = EnsoSupportRequest::findOrFail($id);

        $this->authorizeForTutor($tutor, $request->student_id);

        abort_unless($request->status === 'pending_tutor', 422, 'La solicitud no está pendiente de aprobación.');

        $request->update(['status' => 'approved']);

        broadcast(new SupportRequestUpdated($request->fresh(), $tutor->fullName()));

        return back();
    }

    public function reject(string $id)
    {
        $tutor   = Auth::user();
        $request = EnsoSupportRequest::findOrFail($id);

        $this->authorizeForTutor($tutor, $request->student_id);

        abort_unless($request->status === 'pending_tutor', 422, 'La solicitud no está pendiente de aprobación.');

        $request->update(['status' => 'rejected']);

        broadcast(new SupportRequestUpdated($request->fresh(), $tutor->fullName()));

        return back();
    }

    private function authorizeForTutor($tutor, int $studentId): void
    {
        $isResponsible = $tutor->students()->where('enso_users.id', $studentId)->exists();
        abort_unless($isResponsible, 403, 'No eres responsable de este alumno.');
    }
}
