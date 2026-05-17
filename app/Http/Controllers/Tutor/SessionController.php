<?php

namespace App\Http\Controllers\Tutor;

use App\Events\AppointmentUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use Illuminate\Support\Facades\Auth;

class SessionController extends Controller
{
    public function approve(string $id)
    {
        $tutor       = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        $this->authorizeForTutor($tutor, $appointment->student_id);

        abort_unless($appointment->status === 'pending_tutor', 422, 'La sesión no está pendiente de aprobación.');

        $appointment->update(['status' => 'approved']);

        broadcast(new AppointmentUpdated($appointment->fresh(), $tutor->fullName()));

        return back();
    }

    public function reject(string $id)
    {
        $tutor       = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        $this->authorizeForTutor($tutor, $appointment->student_id);

        abort_unless($appointment->status === 'pending_tutor', 422, 'La sesión no está pendiente de aprobación.');

        $appointment->update(['status' => 'rejected']);

        broadcast(new AppointmentUpdated($appointment->fresh(), $tutor->fullName()));

        return back();
    }

    private function authorizeForTutor($tutor, ?int $studentId): void
    {
        abort_unless($studentId !== null, 403, 'Esta sesión no tiene alumno asignado.');
        $isResponsible = $tutor->students()->where('enso_users.id', $studentId)->exists();
        abort_unless($isResponsible, 403, 'No eres responsable de este alumno.');
    }
}
