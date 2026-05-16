<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class EnsoGamesSessionsSeeder extends Seeder
{
    public function run(): void
    {
        $colAbril    = DB::table('enso_collections')->where('name', 'Colección Abril 2026')->first();
        $studentId   = DB::table('enso_users')->where('email', 'student@enso.local')->value('id');

        if (!$colAbril || !$studentId) {
            $this->command->warn('Datos base insuficientes para crear sesiones de juego.');
            return;
        }

        $knownWordsId = DB::table('enso_games')->where('name', 'Known Words')->value('id');
        $goNoGoId     = DB::table('enso_games')->where('name', 'Go / No-Go')->value('id');

        $cg1 = $knownWordsId ? DB::table('enso_collections_games')
            ->where('collection_id', $colAbril->id)
            ->where('game_id', $knownWordsId)
            ->first() : null;

        $cg2 = $goNoGoId ? DB::table('enso_collections_games')
            ->where('collection_id', $colAbril->id)
            ->where('game_id', $goNoGoId)
            ->first() : null;

        $sessions = array_filter([
            $cg1 ? [
                'collection_game_id' => $cg1->id,
                'student_id'         => $studentId,
                'data'               => $this->generateKnownWordsData(true),
                'is_valid'           => true,
            ] : null,
            $cg2 ? [
                'collection_game_id' => $cg2->id,
                'student_id'         => $studentId,
                'data'               => $this->generateGoNoGoData(false),
                'is_valid'           => false,
            ] : null,
        ]);

        foreach ($sessions as $session) {
            DB::table('enso_games_sessions')->updateOrInsert(
                ['collection_game_id' => $session['collection_game_id'], 'student_id' => $session['student_id']],
                [
                    'data'      => json_encode($session['data']),
                    'is_valid'  => $session['is_valid'],
                    'played_at' => now()->subDays(3),
                ]
            );
        }
    }

    private function generateKnownWordsData(bool $goodPlayer): array
    {
        $rounds = [];
        for ($i = 0; $i < 10; $i++) {
            $rounds[] = [
                'word'    => Arr::random(['Casa', 'Perro', 'Gato', 'Árbol', 'Silla']),
                'correct' => $goodPlayer ? (rand(1, 10) > 2) : (rand(1, 10) > 7),
                'round'   => $i + 1,
            ];
        }

        $correct = count(array_filter($rounds, fn($r) => $r['correct']));

        return [
            'gameType' => 'knownwords',
            'summary'  => [
                'totalAnswers'        => count($rounds),
                'correctAnswers'      => $correct,
                'accuracy'            => round(($correct / count($rounds)) * 100),
                'averageResponseTime' => rand(800, 1500),
            ],
            'detailedResults' => $rounds,
        ];
    }

    private function generateGoNoGoData(bool $goodPlayer): array
    {
        $trials = [];
        for ($i = 0; $i < 20; $i++) {
            $type    = Arr::random(['GO', 'GO', 'GO', 'NOGO']);
            $correct = $goodPlayer ? (rand(1, 10) > 2) : (rand(1, 10) > 6);

            $trials[] = [
                'stimulusType' => $type,
                'correct'      => $correct,
                'responseTime' => ($type === 'GO' && $correct) ? rand(300, 800) : null,
                'errorType'    => !$correct ? ($type === 'GO' ? 'omission' : 'commission') : null,
            ];
        }

        $correctCount = count(array_filter($trials, fn($r) => $r['correct']));
        $commissions  = count(array_filter($trials, fn($r) => $r['errorType'] === 'commission'));
        $omissions    = count(array_filter($trials, fn($r) => $r['errorType'] === 'omission'));
        $rts          = array_filter(array_column($trials, 'responseTime'));
        $avgRt        = count($rts) ? round(array_sum($rts) / count($rts)) : 0;

        return [
            'gameType' => 'gonogo',
            'summary'  => [
                'totalTrials'          => 20,
                'correctAnswers'       => $correctCount,
                'accuracy'             => round(($correctCount / 20) * 100),
                'commissionErrors'     => $commissions,
                'omissionErrors'       => $omissions,
                'averageResponseTime'  => $avgRt,
                'fastestResponse'      => count($rts) ? min($rts) : 0,
                'slowestResponse'      => count($rts) ? max($rts) : 0,
                'impulsivityIndex'     => $commissions > $omissions ? 'high' : 'normal',
            ],
            'detailedResults' => $trials,
        ];
    }
}
