<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\EnsoChatMessage;
use App\Models\EnsoSupportRequest;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SupportRequestController extends Controller
{
    public function store()
    {
        /** @var EnsoUser $student */
        $student = Auth::user();

        $alreadyExists = EnsoSupportRequest::where('student_id', $student->id)
            ->whereNotIn('status', ['rejected', 'closed'])
            ->exists();

        abort_if($alreadyExists, 422, 'Ya tienes una solicitud activa.');

        EnsoSupportRequest::create([
            'student_id'   => $student->id,
            'sop_id'       => null,
            'requested_by' => 'student',
            'status'       => 'pending_tutor',
        ]);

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

        EnsoChatMessage::create([
            'support_request_id' => $supportRequest->id,
            'sender_id'          => $student->id,
            'content'            => $data['content'],
            'sent_at'            => now(),
        ]);

        return back();
    }
}
