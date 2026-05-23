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
            ->get(['cognitive_area', 'metric_key', 'metric_value', 'confidence', 'created_at'])
            ->map(fn($m) => [
                'cognitive_area' => $m->cognitive_area,
                'metric_key'     => $m->metric_key,
                'metric_value'   => $m->metric_value,
                'confidence'     => $m->confidence,
                'created_at'     => $m->created_at?->toIso8601String(),
            ])
            ->toArray();

        if (empty($metrics)) {
            return [
                'insight_text' => null,
                'confidence'   => 0.0,
                'metrics'      => [],
            ];
        }

        $response = Http::timeout(15)->post(
            "{$this->baseUrl}/api/v1/analyze/global",
            [
                'studentId' => $studentId,
                'metrics'   => $metrics,
            ]
        );

        if ($response->failed()) {
            return [
                'updated'   => false,
                'unchanged' => false,
                'message'   => 'No se pudo generar el insight. El microservicio no respondió correctamente.',
                'error'     => $response->json(),
            ];
        }

        return $response->json();
    }
}
