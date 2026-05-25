<?php

namespace App\Http\Controllers\Sop;

use App\Events\AppointmentUpdated;
use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use App\Models\EnsoUser;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CalendarController extends Controller
{
    public function index(Request $request)
    {
        $month = $request->input('month', Carbon::now()->month);
        $year  = $request->input('year',  Carbon::now()->year);
        $date  = Carbon::createFromDate($year, $month, 1);

        $startOfCalendar = $date->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY);
        $endOfCalendar   = $date->copy()->endOfMonth()->endOfWeek(Carbon::SUNDAY);

        $appointments = EnsoAppointment::with(['attendees', 'student.guardians'])
            ->whereBetween('start_time', [
                $startOfCalendar->copy()->startOfDay()->toDateTimeString(),
                $endOfCalendar->copy()->endOfDay()->toDateTimeString(),
            ])
            ->orderBy('start_time')
            ->get();

        $collections = DB::table('enso_collections')
            ->whereBetween('due_date', [
                $startOfCalendar->copy()->startOfDay()->toDateTimeString(),
                $endOfCalendar->copy()->endOfDay()->toDateTimeString(),
            ])
            ->orderBy('due_date')
            ->get();

        $days    = [];
        $current = $startOfCalendar->copy();

        while ($current <= $endOfCalendar) {
            $dayAppointments = $appointments
                ->filter(fn($a) => Carbon::parse($a->start_time)->isSameDay($current))
                ->map(function ($a) {
                    $theme = match ($a->status) {
                        'pending_family' => 'pending',
                        'rejected'       => 'warning',
                        default          => 'brand',
                    };

                    $rejectedByFamily = null;
                    if ($a->status === 'rejected' && $a->student_id) {
                        $rejectedByFamily = $a->student?->guardians->first()?->fullName();
                    }

                    return [
                        'id'              => (string) $a->id,
                        'label'           => $a->title,
                        'type'            => 'appointment',
                        'theme'           => $theme,
                        'status'          => $a->status,
                        'rejectedByFamily' => $rejectedByFamily,
                        'isOnline'        => (bool) $a->is_online,
                        'location'        => $a->location,
                        'meetingLink'     => $a->meeting_link,
                        'time'            => Carbon::parse($a->start_time)->format('H:i'),
                        'startDate'       => Carbon::parse($a->start_time)->format('Y-m-d'),
                        'startTime'       => Carbon::parse($a->start_time)->format('H:i'),
                        'endDate'         => Carbon::parse($a->end_time)->format('Y-m-d'),
                        'endTime'         => Carbon::parse($a->end_time)->format('H:i'),
                        'attendees'       => $a->attendees->map(fn($u) => [
                            'id'   => (string) $u->id,
                            'name' => $u->fullName(),
                        ])->values(),
                    ];
                })
                ->values();

            $dayCollections = $collections
                ->filter(fn($c) => Carbon::parse($c->due_date)->isSameDay($current))
                ->map(fn($c) => [
                    'id'    => 'col-' . $c->id,
                    'label' => $c->name,
                    'type'  => 'collection',
                    'theme' => 'gray',
                    'time'  => null,
                ])
                ->values();

            $days[] = [
                'date'           => $current->format('Y-m-d'),
                'dayNumber'      => $current->day,
                'isToday'        => $current->isToday(),
                'isCurrentMonth' => $current->month == $month,
                'events'         => $dayAppointments->concat($dayCollections)->values(),
            ];

            $current->addDay();
        }

        return Inertia::render('Sop/Calendar', [
            'days'             => $days,
            'currentDateLabel' => ucfirst($date->translatedFormat('F Y')),
            'currentMonth'     => (int) $month,
            'currentYear'      => (int) $year,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'title'       => 'required|string|max:255',
            'startDate'   => 'required|date',
            'startTime'   => 'required',
            'endDate'     => 'required|date|after_or_equal:startDate',
            'endTime'     => 'required|after_or_equal:startTime',
            'attendees'   => 'nullable|array',
            'isOnline'    => 'nullable',
            'location'    => 'nullable|string|max:255',
            'meetingLink' => 'nullable|string|max:2048',
        ]);

        $isOnline   = filter_var($data['isOnline'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $start_time = Carbon::parse($data['startDate'] . ' ' . $data['startTime']);
        $end_time   = Carbon::parse($data['endDate']   . ' ' . $data['endTime']);

        $createdAppointment    = null;
        $needsFamilyApproval   = false;

        DB::transaction(function () use ($data, $isOnline, $start_time, $end_time, &$createdAppointment, &$needsFamilyApproval) {
            $attendeeIds = collect($data['attendees'] ?? [])
                ->map(fn($u) => \is_array($u) ? $u['id'] : $u)
                ->filter()
                ->values();

            $studentId = null;
            if ($attendeeIds->isNotEmpty()) {
                $student = EnsoUser::whereIn('id', $attendeeIds)
                    ->get()
                    ->first(fn($u) => $u->activeRole()?->name === 'student');

                if ($student) {
                    $student = EnsoUser::with('user.userData')->findOrFail($student->id);
                    $isMinor = $student->isMinor();
                    if ($isMinor === null) {
                        abort(422, 'La fecha de nacimiento de este alumno no está registrada. No se puede determinar si requiere aprobación del familiar.');
                    }
                    if ($isMinor === true && !$this->studentHasFamily($student->id)) {
                        abort(422, 'No se puede añadir a este alumno. Los alumnos menores de edad sin familiar legal asignado no pueden participar en citas.');
                    }
                    $studentId = $student->id;
                }
            }

            $needsFamilyApproval = $studentId && $this->studentHasFamily($studentId);

            $appointment = EnsoAppointment::create([
                'title'        => $data['title'],
                'start_time'   => $start_time,
                'end_time'     => $end_time,
                'is_online'    => $isOnline,
                'location'     => $isOnline ? null : ($data['location'] ?? null),
                'meeting_link' => $isOnline ? ($data['meetingLink'] ?? null) : null,
                'student_id'   => $studentId,
                'sop_id'       => $studentId ? Auth::id() : null,
                'status'       => $needsFamilyApproval ? 'pending_family' : 'approved',
            ]);

            if ($attendeeIds->isNotEmpty()) {
                $appointment->attendees()->sync($attendeeIds);
            }

            $createdAppointment = $appointment;
        });

        if ($needsFamilyApproval && $createdAppointment) {
            broadcast(new AppointmentUpdated($createdAppointment->fresh(), ''));
        }

        return back();
    }

    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'title'       => 'required|string|max:255',
            'startDate'   => 'required|date',
            'startTime'   => 'required',
            'endDate'     => 'required|date|after_or_equal:startDate',
            'endTime'     => 'required|after_or_equal:startTime',
            'attendees'   => 'nullable|array',
            'isOnline'    => 'nullable',
            'location'    => 'nullable|string|max:255',
            'meetingLink' => 'nullable|string|max:2048',
        ]);

        $isOnline   = filter_var($data['isOnline'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $start_time = Carbon::parse($data['startDate'] . ' ' . $data['startTime']);
        $end_time   = Carbon::parse($data['endDate']   . ' ' . $data['endTime']);

        DB::transaction(function () use ($id, $data, $isOnline, $start_time, $end_time) {
            $appointment = EnsoAppointment::findOrFail($id);

            $attendeeIds = collect($data['attendees'] ?? [])
                ->map(fn($u) => \is_array($u) ? $u['id'] : $u)
                ->filter()
                ->values();

            $newStudentId = null;
            if ($attendeeIds->isNotEmpty()) {
                $newStudent = EnsoUser::whereIn('id', $attendeeIds)
                    ->get()
                    ->first(fn($u) => $u->activeRole()?->name === 'student');

                if ($newStudent) {
                    $newStudent  = EnsoUser::with('user.userData')->findOrFail($newStudent->id);
                    $isMinorNew  = $newStudent->isMinor();
                    if ($isMinorNew === null) {
                        abort(422, 'La fecha de nacimiento de este alumno no está registrada. No se puede determinar si requiere aprobación del familiar.');
                    }
                    if ($isMinorNew === true && !$this->studentHasFamily($newStudent->id)) {
                        abort(422, 'No se puede añadir a este alumno. Los alumnos menores de edad sin familiar legal asignado no pueden participar en citas.');
                    }
                    $newStudentId = $newStudent->id;
                }
            }

            $statusFields = [];
            if ($newStudentId !== $appointment->student_id) {
                $needsFamilyApproval = $newStudentId && $this->studentHasFamily($newStudentId);
                $statusFields = [
                    'student_id' => $newStudentId,
                    'sop_id'     => $newStudentId ? Auth::id() : null,
                    'status'     => $needsFamilyApproval ? 'pending_family' : 'approved',
                ];
            }

            $appointment->update([
                'title'        => $data['title'],
                'start_time'   => $start_time,
                'end_time'     => $end_time,
                'is_online'    => $isOnline,
                'location'     => $isOnline ? null : ($data['location'] ?? null),
                'meeting_link' => $isOnline ? ($data['meetingLink'] ?? null) : null,
                ...$statusFields,
            ]);

            $appointment->attendees()->sync($attendeeIds);
        });

        return back();
    }

    /**
     * El SOP acepta una solicitud de cita iniciada por alumno o familiar (pending_sop).
     */
    public function confirm(string $id)
    {
        $sop         = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        abort_unless($appointment->status === 'pending_sop', 422, 'La cita no está pendiente de confirmación del SOP.');

        $appointment->update([
            'status' => 'approved',
            'sop_id' => $sop->id,
        ]);

        broadcast(new AppointmentUpdated($appointment->fresh(), $sop->fullName()));

        return back();
    }

    /**
     * El SOP rechaza una solicitud de cita (pending_sop).
     */
    public function rejectRequest(string $id)
    {
        $sop         = Auth::user();
        $appointment = EnsoAppointment::findOrFail($id);

        abort_unless($appointment->status === 'pending_sop', 422, 'La cita no está pendiente de confirmación del SOP.');

        $appointment->update(['status' => 'rejected']);

        broadcast(new AppointmentUpdated($appointment->fresh(), $sop->fullName()));

        return back();
    }

    public function destroy($id)
    {
        EnsoAppointment::findOrFail($id)->delete();
        return response()->noContent();
    }

    private function studentHasFamily(?int $studentId): bool
    {
        if (!$studentId) return false;
        return EnsoUser::find($studentId)?->guardians()->exists() ?? false;
    }
}
