<?php

namespace App\Http\Controllers\Student;

use App\Events\AppointmentReferralUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoSopReferral;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AppointmentController extends Controller
{
    public function store(Request $request)
    {
        $student = EnsoUser::with('user.userData')->findOrFail(Auth::id());

        $data = $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $existing = EnsoSopReferral::where('student_id', $student->id)
            ->where('type', 'appointment')
            ->whereIn('status', ['pending', 'pending_family'])
            ->exists();

        abort_if($existing, 422, 'Ya tienes una solicitud de cita pendiente.');

        $isMinor   = $student->isMinor();
        $hasFamily = $student->guardians()->exists();

        if ($isMinor === null) {
            abort(422, 'Tu fecha de nacimiento no está registrada. Actualízala en tu perfil antes de solicitar una cita.');
        }

        $needsFamilyApproval = $isMinor === true && $hasFamily;

        $referral = EnsoSopReferral::create([
            'teacher_id'  => $student->id,
            'student_id'  => $student->id,
            'type'        => 'appointment',
            'urgency'     => 'normal',
            'reason'      => $data['reason'],
            'status'      => $needsFamilyApproval ? 'pending_family' : 'pending',
            'sender_role' => 'student',
        ]);

        if ($needsFamilyApproval) {
            broadcast(new AppointmentReferralUpdated($referral->fresh()));
        }

        return back()->with('success', 'Solicitud de cita enviada correctamente.');
    }
}
