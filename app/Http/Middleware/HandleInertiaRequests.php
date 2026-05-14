<?php

namespace App\Http\Middleware;

use App\Models\EnsoAppointment;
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
            'upcomingNotifications' => function () use ($request) {
                if (! $request->user()) return [];

                $role = $request->user()->activeRole()?->name;
                if (! in_array($role, ['sop', 'teacher'])) return [];

                return EnsoAppointment::whereHas(
                    'attendees',
                    fn ($q) => $q->where('user_id', $request->user()->id)
                )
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
        ];
    }
}
