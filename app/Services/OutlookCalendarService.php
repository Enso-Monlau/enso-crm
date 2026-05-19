<?php

namespace App\Services;

use App\Models\EnsoAppointment;
use Illuminate\Support\Facades\Http;

class OutlookCalendarService
{
    public function createTeamsMeeting(EnsoAppointment $appointment, string $accessToken): array
    {
        $payload = [
            'subject' => $appointment->title,
            'start' => [
                'dateTime' => $appointment->start_time->toIso8601String(),
                'timeZone' => 'Europe/Madrid',
            ],
            'end' => [
                'dateTime' => $appointment->end_time->toIso8601String(),
                'timeZone' => 'Europe/Madrid',
            ],
            'isOnlineMeeting' => true,
            'onlineMeetingProvider' => 'teamsForBusiness',
        ];

        $response = Http::withToken($accessToken)
            ->post('https://graph.microsoft.com/v1.0/me/events', $payload);
            // ->json();
        
        dd($response->json());

        return [
            'event_id' => $response['id'],
            'join_url' => $response['onlineMeeting']['joinUrl'] ?? null,
        ];
    }
}
