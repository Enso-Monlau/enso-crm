<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Models\EnsoAppointment;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CalendarController extends Controller
{
    public function index(Request $request)
    {
        $month = $request->input('month', Carbon::now()->month);
        $year = $request->input('year', Carbon::now()->year);
        $date = Carbon::createFromDate($year, $month, 1);

        $startOfCalendar = $date->copy()->startOfMonth()->startOfWeek(Carbon::MONDAY);
        $endOfCalendar = $date->copy()->endOfMonth()->endOfWeek(Carbon::SUNDAY);

        $appointments = EnsoAppointment::with('attendees')
            ->whereBetween('start_time', [
                $startOfCalendar->startOfDay()->toDateTimeString(),
                $endOfCalendar->endOfDay()->toDateTimeString()
            ])
            ->get();

        $collections = DB::table('enso_collections')
            ->whereBetween('due_date', [
                $startOfCalendar->startOfDay()->toDateTimeString(),
                $endOfCalendar->endOfDay()->toDateTimeString()
            ])
            ->get();

        $days = [];
        $current = $startOfCalendar->copy();

        while ($current <= $endOfCalendar) {
            $dateString = $current->format('Y-m-d');

            // Filtrar eventos que ocurren en este día
            $dayAppointments = $appointments->filter(function ($appt) use ($current) {
                return Carbon::parse($appt->start_time)->isSameDay($current);
            })->map(function ($appt) {
                return [
                    'id' => (string) $appt->id,
                    'label' => $appt->title,
                    'type' => 'appointment',
                    'time' => Carbon::parse($appt->start_time)->format('H:i'),
                    // Datos extra para cuando se abra el SlideOver al hacer click en el evento
                    // 'extendedProps' => [
                    //     'id' => (string) $app->id,
                    //     'label' => $app->title,
                    //     'startDate' => Carbon::parse($app->start_time)->format('Y-m-d'),
                    //     'startTime' => Carbon::parse($app->start_time)->format('H:i'),
                    //     'endDate' => Carbon::parse($app->end_time)->format('Y-m-d'),
                    //     'endTime' => Carbon::parse($app->end_time)->format('H:i'),
                    //     'attendees' => $app->attendees->map(fn($u) => [
                    //         'value' => (string) $u->id,
                    //         'label' => $u->fullName(),
                    //     ]),
                    // ]
                ];
            })->values();

            $dayCollections = $collections->filter(function ($coll) use ($current) {
                return Carbon::parse($coll->due_date)->isSameDay($current);
            })->map(function ($coll) {
                return [
                    'id' => (string) $coll->id,
                    'label' => $coll->name,
                    'type' => 'collection',
                    'time' => Carbon::parse($coll->due_date)->format('H:i'),
                    'theme' => 'gray',
                ];
            });

            $days[] = [
                'date' => $dateString,
                'dayNumber' => $current->day,
                'isToday' => $current->isToday(),
                'isCurrentMonth' => $current->month == $month,
                'events' => $dayAppointments->concat($dayCollections)->values(),
            ];

            $current->addDay();
        }

        return Inertia::render('Sop/Calendar', [
            'days' => $days,
            'currentDateLabel' => ucfirst($date->translatedFormat('F Y')),
            'currentMonth' => (int) $month,
            'currentYear' => (int) $year,
        ]);
    }


    public function store(Request $request)
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'startDate' => 'required|date',
            'startTime' => 'required',
            'endDate' => 'required|date|after_or_equal:startDate',
            'endTime' => 'required|after_or_equal:startTime',
            'attendees' => 'nullable|array',
        ]);

        $start_time = Carbon::parse($data['startDate'] . ' ' . $data['startTime']);
        $end_time = Carbon::parse($data['endDate'] . ' ' . $data['endTime']);

        DB::transaction(function () use ($data, $start_time, $end_time) {
            $appointment = EnsoAppointment::create([
                'title' => $data['title'],
                'start_time' => $start_time,
                'end_time' => $end_time,
            ]);

            if (!empty($data['attendees'])) {
                // Extraemos solo el ID ('value') de cada objeto de asistente
                $attendeeIds = collect($data['attendees'])->map(function ($user) {
                    return is_array($user) ? $user['id'] : $user;
                })->filter()->values();

                $appointment->attendees()->sync($attendeeIds);
            }
        });

        return back();
    }

    public function update(Request $request, $id)
    {
        // $data = $request->validate([
        //     'title' => 'required|string|max:255',
        //     'startDate' => 'required|date',
        //     'startTime' => 'required',
        //     'endDate' => 'required|date|after_or_equal:startDate',
        //     'endTime' => 'required',
        //     'attendees' => 'nullable|array',
        // ]);

        // $start_time = Carbon::parse($data['startDate'] . ' ' . $data['startTime']);
        // $end_time = Carbon::parse($data['endDate'] . ' ' . $data['endTime']);

        // DB::transaction(function () use ($id, $data, $start_time, $end_time) {
        //     $appointment = EnsoAppointment::findOrFail($id);
        //     $appointment->update([
        //         'title' => $data['title'],
        //         'start_time' => $start_time,
        //         'end_time' => $end_time,
        //     ]);

        //     if (isset($data['attendees'])) {
        //         $attendeeIds = collect($data['attendees'])->map(function ($user) {
        //             return is_array($user) ? $user['id'] : $user;
        //         })->filter()->values();

        //         $appointment->attendees()->sync($attendeeIds);
        //     } else {
        //         $appointment->attendees()->sync([]);
        //     }
        // });

        // return back();
    }

    public function destroy($id)
    {
        $appointment = EnsoAppointment::findOrFail($id);
        $appointment->delete();
        return back();
    }
}
