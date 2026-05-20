<?php

namespace App\Http\Controllers\Tutor;

use App\Events\AppointmentRequested;
use App\Events\AppointmentUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SessionController extends Controller
{
    /**
     * El tutor solicita una cita para su alumno.
     * Queda en pending_sop para que el SOP confirme el hueco en su agenda.
     */
    public function store(Request $request)
    {
        $tutor = Auth::user();
        $data  = $request->validate([
            'student_id'   => 'required|exists:enso_users,id',
            'title'        => 'required|string|max:255',
            'start_time'   => 'required|date',
            'end_time'     => 'required|date|after:start_time',
            'observations' => 'nullable|string|max:1000',
        ]);

        $this->authorizeForTutor($tutor, (int) $data['student_id']);

        $appointment = EnsoAppointment::create([
            'title'        => $data['title'],
            'student_id'   => (int) $data['student_id'],
            'sop_id'       => null,
            'start_time'   => Carbon::parse($data['start_time']),
            'end_time'     => Carbon::parse($data['end_time']),
            'status'       => 'pending_sop',
            'observations' => $data['observations'] ?? null,
        ]);

        broadcast(new AppointmentRequested($appointment->fresh(), 'tutor'));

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
