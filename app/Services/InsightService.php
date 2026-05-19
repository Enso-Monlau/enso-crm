<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use App\Models\EnsoGameSession;
use App\Models\EnsoGameMetric;

class InsightService
{
    protected string $baseUrl;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('services.insight.url'), '/');
    }

    public function analyze(int $sessionId): array
    {
        $session = EnsoGameSession::findOrFail($sessionId);

        $payload = [
            'sessionId' => $session->id,
            'studentId' => $session->student_id,
            'payload'   => $session->data,
        ];

        $response = Http::timeout(10)->post(
            "{$this->baseUrl}/api/v1/analyze",
            $payload
        );

        return $response->json();
    }

    public function generateStudentInsight(int $studentId): array
    {
        $metrics = EnsoGameMetric::where('student_id', $studentId)
            ->get(['cognitive_area', 'metric_key', 'metric_value', 'confidence'])
            ->toArray();

        $payload = [
            'studentId' => $studentId,
            'metrics'   => $metrics,
        ];

        $response = Http::timeout(10)->post(
            "{$this->baseUrl}/api/v1/student-insight",
            $payload
        );

        return $response->json();
    }
}
