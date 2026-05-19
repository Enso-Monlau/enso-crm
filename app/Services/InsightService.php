<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class InsightService
{
    protected string $baseUrl;

    public function __construct()
    {
        $this->baseUrl = config('services.insight.url');
    }

    public function analyze(int $sessionId): array
    {
        $response = Http::timeout(10)->get(
            "{$this->baseUrl}/api/v1/analyze/{$sessionId}"
        );

        return $response->json();
    }
}
