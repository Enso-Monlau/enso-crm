<?php

namespace App\Http\Controllers\Tutor;

use App\Events\AppointmentUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use App\Models\EnsoSopReferral;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SessionController extends Controller
{
    public function store(Request $request)
    {
        $tutor = Auth::user();
        $data  = $request->validate([
            'student_id' => 'required|exists:enso_users,id',
            'reason'     => 'required|string|max:500',
        ]);

        $this->authorizeForTutor($tutor, (int) $data['student_id']);

        EnsoSopReferral::create([
            'teacher_id' => $tutor->id,
            'student_id' => (int) $data['student_id'],
            'type'       => 'appointment',
            'urgency'    => 'normal',
            'reason'     => $data['reason'],
            'status'     => 'pending',
        ]);

        return back();
    }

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
