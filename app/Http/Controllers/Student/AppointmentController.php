<?php

namespace App\Http\Controllers\Student;

use App\Events\AppointmentRequested;
use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AppointmentController extends Controller
{
    public function store(Request $request)
    {
        $student = EnsoUser::with('user.userData')->findOrFail(Auth::id());

        $isMinor  = $student->isMinor();
        $hasTutor = $student->tutors()->exists();

        abort_if($isMinor === null, 422, 'Tu fecha de nacimiento no está registrada. Actualízala en tu perfil antes de solicitar una cita.');

        if ($isMinor === true && !$hasTutor) {
            abort(422, 'Los alumnos menores de edad necesitan un tutor legal asignado para solicitar citas.');
        }

        $data = $request->validate([
            'title'      => 'required|string|max:255',
            'start_time' => 'required|date|after:now',
            'end_time'   => 'required|date|after:start_time',
        ]);

        // Menor con tutor: espera aprobación del tutor.
        // Adulto sin tutor: el SOP debe confirmar el hueco (pending_sop).
        $status = $hasTutor ? 'pending_tutor' : 'pending_sop';

        $appointment = EnsoAppointment::create([
            'title'      => $data['title'],
            'student_id' => $student->id,
            'sop_id'     => null,
            'start_time' => Carbon::parse($data['start_time']),
            'end_time'   => Carbon::parse($data['end_time']),
            'status'     => $status,
        ]);

        if ($status === 'pending_sop') {
            broadcast(new AppointmentRequested($appointment->fresh(), 'student'));
        }

        return back()->with('success', 'Solicitud de cita enviada correctamente.');
    }
}
