<?php

namespace App\Http\Controllers\Student;

use App\Events\ChatMessageSent;
use App\Events\StudentSentMessage;
use App\Events\SupportRequestUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoChatMessage;
use App\Models\EnsoSupportRequest;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SupportRequestController extends Controller
{
    public function store()
    {
        $student = EnsoUser::with('user.userData')->findOrFail(Auth::id());

        $isMinor  = $student->isMinor();
        $hasTutor = $student->tutors()->exists();

        if ($isMinor === null) {
            abort(422, 'Tu fecha de nacimiento no está registrada. Actualízala en tu perfil antes de solicitar ayuda.');
        }

        if ($isMinor === true && !$hasTutor) {
            abort(422, 'Los alumnos menores de edad necesitan un tutor legal asignado para solicitar ayuda.');
        }

        $alreadyExists = EnsoSupportRequest::where('student_id', $student->id)
            ->whereNotIn('status', ['rejected', 'closed'])
            ->exists();

        abort_if($alreadyExists, 422, 'Ya tienes una solicitud activa.');

        // Adulto sin tutor: aprobación automática. Con tutor: espera confirmación del tutor.
        $supportRequest = EnsoSupportRequest::create([
            'student_id'   => $student->id,
            'sop_id'       => null,
            'requested_by' => 'student',
            'status'       => $hasTutor ? 'pending_tutor' : 'approved',
        ]);

        broadcast(new SupportRequestUpdated($supportRequest->fresh()));

        return back();
    }

    public function close(string $id)
    {
        /** @var EnsoUser $student */
        $student        = Auth::user();
        $supportRequest = EnsoSupportRequest::where('id', $id)
            ->where('student_id', $student->id)
            ->where('status', 'approved')
            ->firstOrFail();

        $supportRequest->update(['status' => 'closed']);

        broadcast(new SupportRequestUpdated($supportRequest->fresh()));

        return back();
    }

    public function sendMessage(Request $request, string $id)
    {
        /** @var EnsoUser $student */
        $student        = Auth::user();
        $supportRequest = EnsoSupportRequest::where('id', $id)
            ->where('student_id', $student->id)
            ->where('status', 'approved')
            ->firstOrFail();

        $data = $request->validate(['content' => 'required|string|max:2000']);

        $message = EnsoChatMessage::create([
            'support_request_id' => $supportRequest->id,
            'sender_id'          => $student->id,
            'content'            => $data['content'],
            'sent_at'            => now(),
        ]);

        broadcast(new ChatMessageSent($message))->toOthers();

        // Notificar al tutor legal del alumno
        $tutor = $student->tutors()->first();
        if ($tutor) {
            broadcast(new StudentSentMessage($student, $tutor));
        }

        return response()->json([
            'id'         => (string) $message->id,
            'senderId'   => (string) $student->id,
            'senderName' => 'Tú',
            'senderRole' => 'student',
            'content'    => $message->content,
            'sentAt'     => Carbon::parse($message->sent_at)->format('H:i'),
        ]);
    }
}
