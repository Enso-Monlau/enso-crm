<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use App\Services\InsightService;
use App\Models\EnsoInsight;

class GenerateStudentInsight implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $studentId;

    public function __construct(int $studentId)
    {
        $this->studentId = $studentId;
    }

    public function handle(InsightService $insight): void
    {
        $response = $insight->generateStudentInsight($this->studentId);

        EnsoInsight::create([
            'student_id' => $this->studentId,
            'session_id' => null,
            'source'     => 'ai',
            'type'       => 'global',
            'content'    => $response['insight_text'],
            'confidence' => $response['confidence'] ?? null,
        ]);
    }
}
