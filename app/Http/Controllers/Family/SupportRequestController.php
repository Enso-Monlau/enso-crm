<?php

namespace App\Http\Controllers\Family;

use App\Events\SupportRequestUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoSupportRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class SupportRequestController extends Controller
{
    /**
     * El familiar inicia el chat directamente: es el propio aprobador,
     * por lo que la solicitud se crea ya en estado 'approved'.
     */
    public function store(Request $request)
    {
        $family = Auth::user();
        $data   = $request->validate(['student_id' => 'required|exists:enso_users,id']);

        $this->authorizeForFamily($family, (int) $data['student_id']);

        $existing = EnsoSupportRequest::where('student_id', $data['student_id'])
            ->whereNotIn('status', ['rejected', 'closed'])
            ->exists();
        abort_if($existing, 422, 'Este alumno ya tiene una conversación activa o pendiente.');

        $supportRequest = EnsoSupportRequest::create([
            'student_id'   => (int) $data['student_id'],
            'sop_id'       => null,
            'requested_by' => 'family',
            'status'       => 'approved',
        ]);

        broadcast(new SupportRequestUpdated($supportRequest->fresh()));

        return back();
    }

    public function approve(string $id)
    {
        $family  = Auth::user();
        $request = EnsoSupportRequest::findOrFail($id);

        $this->authorizeForFamily($family, $request->student_id);

        abort_unless($request->status === 'pending_family', 422, 'La solicitud no está pendiente de aprobación.');

        $request->update(['status' => 'approved']);

        broadcast(new SupportRequestUpdated($request->fresh(), $family->fullName()));

        return back();
    }

    public function reject(string $id)
    {
        $family  = Auth::user();
        $request = EnsoSupportRequest::findOrFail($id);

        $this->authorizeForFamily($family, $request->student_id);

        abort_unless($request->status === 'pending_family', 422, 'La solicitud no está pendiente de aprobación.');

        $request->update(['status' => 'rejected']);

        broadcast(new SupportRequestUpdated($request->fresh(), $family->fullName()));

        return back();
    }

    private function authorizeForFamily($family, int $studentId): void
    {
        $isResponsible = $family->students()->where('enso_users.id', $studentId)->exists();
        abort_unless($isResponsible, 403, 'No eres responsable de este alumno.');
    }
}
