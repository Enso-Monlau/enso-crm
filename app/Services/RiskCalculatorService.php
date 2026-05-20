<?php

namespace App\Services;

use App\Models\EnsoGameSession;
use App\Models\EnsoStudentMetric;

class RiskCalculatorService
{
    private const PRIORITY  = ['high' => 3, 'medium' => 2, 'low' => 1];
    private const LEVEL_MAP = ['alto' => 'high', 'medio' => 'medium', 'bajo' => 'low'];
    private const ORDER     = ['alto', 'medio', 'bajo'];
    private const REVERSE   = [1 => 'low', 2 => 'medium', 3 => 'high'];

    /**
     * Calcula el nivel de riesgo del alumno a partir de sus últimas 10 sesiones válidas
     * y actualiza la tabla enso_student_metrics.
     */
    public function compute(int $studentId): void
    {
        $sessions = EnsoGameSession::with('collectionGame')
            ->where('student_id', $studentId)
            ->where('is_valid', true)
            ->where('played_at', '>=', now()->subMonth())
            ->get();

        if ($sessions->isEmpty()) return;

        $scores = $sessions
            ->map(fn(EnsoGameSession $s) => $this->evaluateSession($s))
            ->filter()
            ->map(fn(string $level) => self::PRIORITY[$level])
            ->values();

        if ($scores->isEmpty()) return;

        $worst = self::REVERSE[(int) round($scores->average())];

        EnsoStudentMetric::upsert(
            [['student_id' => $studentId, 'risk_level' => $worst, 'last_computed' => now()]],
            ['student_id'],
            ['risk_level', 'last_computed']
        );
    }

    private function evaluateSession(EnsoGameSession $session): ?string
    {
        $rules = $session->collectionGame?->risk_rules ?? [];
        if (empty($rules)) return null;

        $numErrors       = (int) ($session->data['numErrors'] ?? 0);
        $durationSeconds = ((int) ($session->data['duration'] ?? 0)) / 1000;

        foreach (self::ORDER as $spanishLevel) {
            $rule = collect($rules)->firstWhere('level', $spanishLevel);
            if (!$rule) continue;

            if ($this->matches((array) $rule, $numErrors, $durationSeconds)) {
                return self::LEVEL_MAP[$spanishLevel];
            }
        }

        return null;
    }

    private function matches(array $rule, int $errors, float $seconds): bool
    {
        $minE = $rule['minErrors'] ?? null;
        $maxE = $rule['maxErrors'] ?? null;
        $minT = $rule['minTime']   ?? null;
        $maxT = $rule['maxTime']   ?? null;

        if ($minE !== null && $errors < $minE) return false;
        if ($maxE !== null && $errors > $maxE) return false;
        if ($minT !== null && $seconds < $minT) return false;
        if ($maxT !== null && $seconds > $maxT) return false;

        // At least one bound must be defined for the rule to be meaningful
        return $minE !== null || $maxE !== null || $minT !== null || $maxT !== null;
    }
}
