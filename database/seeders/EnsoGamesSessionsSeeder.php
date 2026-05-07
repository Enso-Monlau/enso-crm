<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class EnsoGamesSessionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $gamesSessions = [
            [
                'collection_game_id' => 1,
                'student_id' => 4,
                'data' => $this->generateFakeKnownWordsData(true),
                'is_valid' => true,
            ],
            [
                'collection_game_id' => 2,
                'student_id' => 4,
                'data' => $this->generateFakeGoNoGoData(false),
                'is_valid' => false,
            ],
        ];

        foreach ($gamesSessions as $session) {
            \DB::table('enso_games_sessions')->updateOrInsert(
                [
                    'collection_game_id' => $session['collection_game_id'],
                    'student_id' => $session['student_id'],
                ],
                [
                    'data' => json_encode($session['data']),
                    'is_valid' => $session['is_valid'],
                    'played_at' => now(),
                ]
            );
        }

    }
    private function generateFakeKnownWordsData(bool $isGoodPlayer): array
    {
        $totalRounds = 10;
        $todos = [];

        for ($i = 0; $i < $totalRounds; $i++) {
            $todos[] = [
                'word' => Arr::random(['Casa', 'Perro', 'Gato', 'Árbol', 'Silla']),
                'correct' => $isGoodPlayer ? (rand(1, 10) > 2) : (rand(1, 10) > 7),
                'round' => $i + 1
            ];
        }

        $aciertos = count(array_filter($todos, fn($r) => $r['correct']));

        return [
            'gameType' => 'knownwords',
            'summary' => [
                'totalAnswers' => count($todos),
                'correctAnswers' => $aciertos,
                'accuracy' => round(($aciertos / count($todos)) * 100),
                'averageResponseTime' => 0,
            ],
            'detailedResults' => $todos,
        ];
    }
    private function generateFakeGoNoGoData(bool $isGoodPlayer): array
    {
        $totalTrials = 20;
        $results = [];

        // Generamos resultados individuales (detailedResults)
        for ($i = 0; $i < $totalTrials; $i++) {
            $type = Arr::random(['GO', 'GO', 'GO', 'NOGO']); // Más GO que NOGO es lo habitual
            $correct = $isGoodPlayer ? (rand(1, 10) > 2) : (rand(1, 10) > 6);

            $results[] = [
                'stimulusType' => $type,
                'correct' => $correct,
                'responseTime' => ($type === 'GO' && $correct) ? rand(300, 800) : null,
                'errorType' => !$correct ? ($type === 'GO' ? 'omission' : 'commission') : null,
            ];
        }

        // Cálculos rápidos para el summary
        $correctAnswers = count(array_filter($results, fn($r) => $r['correct']));
        $commissions = count(array_filter($results, fn($r) => $r['errorType'] === 'commission'));
        $omissions = count(array_filter($results, fn($r) => $r['errorType'] === 'omission'));
        $rts = array_filter(array_column($results, 'responseTime'));
        $media = count($rts) ? array_sum($rts) / count($rts) : 0;

        return [
            'gameType' => 'gonogo',
            'summary' => [
                'totalTrials' => $totalTrials,
                'totalAnswers' => $totalTrials,
                'correctAnswers' => $correctAnswers,
                'accuracy' => round(($correctAnswers / $totalTrials) * 100),
                'commissionErrors' => $commissions,
                'omissionErrors' => $omissions,
                'commissionRate' => ($commissions / 5) * 100, // asumiendo ~5 NOGO
                'omissionRate' => ($omissions / 15) * 100,   // asumiendo ~15 GO
                'goAccuracy' => $isGoodPlayer ? 90 : 50,
                'nogoAccuracy' => $isGoodPlayer ? 85 : 40,
                'averageResponseTime' => $media,
                'fastestResponse' => count($rts) ? min($rts) : 0,
                'slowestResponse' => count($rts) ? max($rts) : 0,
                'responseVariability' => rand(50, 150),
                'impulsivityIndex' => $commissions > $omissions ? 'high' : 'normal',
            ],
            'detailedResults' => $results,
        ];
    }
}
