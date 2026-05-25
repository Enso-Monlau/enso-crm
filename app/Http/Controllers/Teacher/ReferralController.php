<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\EnsoSopReferral;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ReferralController extends Controller
{
    public function store(Request $request)
    {
        $teacher = Auth::user();

        $data = $request->validate([
            'student_id' => 'required|exists:enso_users,id',
            'type'       => 'required|in:chat,appointment,general',
            'urgency'    => 'required|in:normal,high',
            'reason'     => 'required|string|max:500',
        ]);

        // Verificar que el alumno pertenece a un grupo gestionado por este teacher
        $myGroupIds      = $this->myManagedGroupIds();
        $studentInGroup  = \Illuminate\Support\Facades\DB::table('enso_users_groups')
            ->whereIn('group_id', $myGroupIds)
            ->where('user_id', $data['student_id'])
            ->exists();

        abort_unless($studentInGroup, 403, 'No tienes permiso para derivar a este alumno.');

        EnsoSopReferral::create([
            'teacher_id'  => $teacher->id,
            'student_id'  => (int) $data['student_id'],
            'type'        => $data['type'],
            'urgency'     => $data['urgency'],
            'reason'      => $data['reason'],
            'status'      => 'pending',
            'sender_role' => 'teacher',
        ]);

        return back()->with('success', 'Derivación enviada al equipo de Orientación.');
    }
}
