<?php

namespace App\Http\Controllers\Student;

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
            ->where('status', 'pending')
            ->exists();

        abort_if($existing, 422, 'Ya tienes una solicitud de cita pendiente.');

        EnsoSopReferral::create([
            'teacher_id' => $student->id,
            'student_id' => $student->id,
            'type'       => 'appointment',
            'urgency'    => 'normal',
            'reason'     => $data['reason'],
            'status'     => 'pending',
        ]);

        return back()->with('success', 'Solicitud de cita enviada correctamente.');
    }
}
