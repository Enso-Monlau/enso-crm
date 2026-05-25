<?php

namespace App\Http\Controllers\Family;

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
        $family = Auth::user();
        $data   = $request->validate([
            'student_id' => 'required|exists:enso_users,id',
            'reason'     => 'required|string|max:500',
        ]);

        $this->authorizeForFamily($family, (int) $data['student_id']);

        EnsoSopReferral::create([
            'teacher_id'  => $family->id,
            'student_id'  => (int) $data['student_id'],
            'type'        => 'appointment',
            'urgency'     => 'normal',
            'reason'      => $data['reason'],
            'status'      => 'pending',
            'sender_role' => 'family',
        ]);

        return back();
    }

    public function approve(string $id)
    {
        $family      = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        $this->authorizeForFamily($family, $appointment->student_id);

        abort_unless($appointment->status === 'pending_family', 422, 'La sesión no está pendiente de aprobación.');

        $appointment->update(['status' => 'approved']);

        broadcast(new AppointmentUpdated($appointment->fresh(), $family->fullName()));

        return back();
    }

    public function reject(string $id)
    {
        $family      = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        $this->authorizeForFamily($family, $appointment->student_id);

        abort_unless($appointment->status === 'pending_family', 422, 'La sesión no está pendiente de aprobación.');

        $appointment->update(['status' => 'rejected']);

        broadcast(new AppointmentUpdated($appointment->fresh(), $family->fullName()));

        return back();
    }

    public function approveReferral(string $id)
    {
        $family   = Auth::user();
        $referral = EnsoSopReferral::findOrFail($id);

        $this->authorizeForFamily($family, $referral->student_id);

        abort_unless($referral->status === 'pending_family', 422, 'La solicitud no está pendiente de aprobación.');

        $referral->update(['status' => 'pending']);

        return back();
    }

    public function rejectReferral(string $id)
    {
        $family   = Auth::user();
        $referral = EnsoSopReferral::findOrFail($id);

        $this->authorizeForFamily($family, $referral->student_id);

        abort_unless($referral->status === 'pending_family', 422, 'La solicitud no está pendiente de aprobación.');

        $referral->update(['status' => 'dismissed']);

        return back();
    }

    private function authorizeForFamily($family, ?int $studentId): void
    {
        abort_unless($studentId !== null, 403, 'Esta sesión no tiene alumno asignado.');
        $isResponsible = $family->students()->where('enso_users.id', $studentId)->exists();
        abort_unless($isResponsible, 403, 'No eres responsable de este alumno.');
    }
}
