<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use App\Services\InsightService;
use App\Models\EnsoGameSession;
use App\Models\EnsoGameMetric;
use App\Models\EnsoInsight;

class AnalyzeGameSession implements ShouldQueue
{
    use Queueable;

    public int $sessionId;

    public function __construct(int $sessionId)
    {
        $this->sessionId = $sessionId;
    }

    public function handle(InsightService $insight): void
    {
        $session = EnsoGameSession::findOrFail($this->sessionId);

        $response = $insight->analyze($this->sessionId);

        foreach ($response['metrics'] as $metric) {
            EnsoGameMetric::create([
                'session_id'     => $this->sessionId,
                'student_id'     => $session->student_id,
                'cognitive_area' => $metric['cognitive_area'],
                'metric_key'     => $metric['metric_key'],
                'metric_value'   => $metric['metric_value'],
                'confidence'     => $metric['confidence'],
            ]);
        }

        if (!empty($response['insight_text'])) {
        EnsoInsight::create([
            'student_id' => $session->student_id,
            'session_id' => $session->id,
            'source'     => 'ai',
            'type'       => 'cognitive',
            'content'    => $response['insight_text'],
            'confidence' => $response['confidence'] ?? null,
        ]);
    }
    }
}
