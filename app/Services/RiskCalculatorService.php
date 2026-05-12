<?php

namespace App\Services;

use App\Models\EnsoGameSession;
use App\Models\EnsoStudentMetric;

class RiskCalculatorService
{
    private const PRIORITY = ['high' => 3, 'medium' => 2, 'low' => 1];
    private const LEVEL_MAP = ['alto' => 'high', 'medio' => 'medium', 'bajo' => 'low'];
    private const ORDER = ['alto', 'medio', 'bajo'];

    /**
     * Calcula el nivel de riesgo del alumno a partir de sus últimas 10 sesiones
     * y actualiza la tabla enso_student_metrics.
     */
    public function compute(int $studentId): void
    {
        $sessions = EnsoGameSession::with('collectionGame')
            ->where('student_id', $studentId)
            ->orderByDesc('played_at')
            ->limit(10)
            ->get();

        if ($sessions->isEmpty()) return;

        $levels = $sessions
            ->map(fn($s) => $this->evaluateSession($s))
            ->filter()
            ->values()
            ->toArray();

        if (empty($levels)) return;

        $worst = array_reduce($levels, function ($carry, $level) {
            if ($carry === null) return $level;
            return (self::PRIORITY[$level] ?? 0) > (self::PRIORITY[$carry] ?? 0) ? $level : $carry;
        });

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
        return ($minE !== null || $maxE !== null || $minT !== null || $maxT !== null);
    }
}
