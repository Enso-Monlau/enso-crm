<?php

namespace App\Http\Middleware;

use App\Models\EnsoAppointment;
use App\Models\EnsoSupportRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return [
            ...parent::share($request),

            'auth' => [
                'user' => $request->user() ? [
                    'id'          => $request->user()->id,
                    'name'        => $request->user()->name,
                    'email'       => $request->user()->email,
                    'role'        => $request->user()->activeRole()?->name,
                    'avatar_path' => null,
                ] : null,
            ],

            // Próximas sesiones (SOP / Teacher) — campana existente
            'upcomingNotifications' => function () use ($request) {
                if (! $request->user()) return [];

                $role = $request->user()->activeRole()?->name;
                if (! in_array($role, ['sop', 'teacher'])) return [];

                return EnsoAppointment::whereHas(
                    'attendees',
                    fn ($q) => $q->where('user_id', $request->user()->id)
                )
                    ->where('status', 'approved')
                    ->where('start_time', '>=', now())
                    ->where('start_time', '<=', now()->addDays(7))
                    ->orderBy('start_time')
                    ->limit(5)
                    ->get()
                    ->map(fn ($a) => [
                        'id'        => (string) $a->id,
                        'title'     => $a->title,
                        'dateLabel' => Carbon::parse($a->start_time)->isoFormat('ddd D MMM, HH:mm'),
                    ])
                    ->toArray();
            },

            // Notificaciones de acción: pendientes / rechazos
            'actionNotifications' => function () use ($request) {
                if (! $request->user()) return [];

                $role = $request->user()->activeRole()?->name;
                $user = $request->user();
                $notifications = [];

                if ($role === 'family') {
                    $studentIds = $user->students()->pluck('enso_users.id');

                    $pendingChats = EnsoSupportRequest::whereIn('student_id', $studentIds)
                        ->where('status', 'pending_family')
                        ->with('student')
                        ->get();

                    foreach ($pendingChats as $r) {
                        $notifications[] = [
                            'id'      => 'chat-' . $r->id,
                            'type'    => 'pending_chat',
                            'title'   => 'Solicitud de chat pendiente',
                            'body'    => $r->student->fullName() . ' ha pedido hablar con orientación',
                            'variant' => 'yellow',
                        ];
                    }

                    $pendingSessions = EnsoAppointment::whereIn('student_id', $studentIds)
                        ->where('status', 'pending_family')
                        ->with('student')
                        ->get();

                    foreach ($pendingSessions as $a) {
                        $notifications[] = [
                            'id'      => 'session-' . $a->id,
                            'type'    => 'pending_session',
                            'title'   => 'Sesión pendiente de aprobación',
                            'body'    => $a->title . ' — ' . Carbon::parse($a->start_time)->isoFormat('D MMM, HH:mm'),
                            'variant' => 'yellow',
                        ];
                    }
                }

                if ($role === 'sop') {
                    $rejectedSessions = EnsoAppointment::where('sop_id', $user->id)
                        ->where('status', 'rejected')
                        ->get();

                    foreach ($rejectedSessions as $a) {
                        $notifications[] = [
                            'id'      => 'rej-session-' . $a->id,
                            'type'    => 'rejected_session',
                            'title'   => 'Sesión rechazada por el familiar',
                            'body'    => $a->title . ' — ' . Carbon::parse($a->start_time)->isoFormat('D MMM, HH:mm'),
                            'variant' => 'red',
                        ];
                    }

                    $pendingChatsForSop = EnsoSupportRequest::where('status', 'approved')
                        ->whereNull('sop_id')
                        ->with('student')
                        ->limit(5)
                        ->get();

                    foreach ($pendingChatsForSop as $r) {
                        $notifications[] = [
                            'id'      => 'approved-chat-' . $r->id,
                            'type'    => 'pending_chat',
                            'title'   => 'Chat aprobado por familiar',
                            'body'    => $r->student->fullName() . ' necesita orientación',
                            'variant' => 'green',
                        ];
                    }
                }

                return $notifications;
            },

            // Selector de hijo en header (familiar)
            'familyStudents' => function () use ($request) {
                if (! $request->user()) return [];
                if ($request->user()->activeRole()?->name !== 'family') return [];

                return $request->user()->students()
                    ->get()
                    ->map(fn ($s) => [
                        'id'   => (string) $s->id,
                        'name' => $s->fullName(),
                    ])
                    ->toArray();
            },

            'familySelectedStudentId' => fn () => $request->query('student'),

            'flash' => [
                'status' => fn () => $request->session()->get('status'),
            ],
        ];
    }
}
