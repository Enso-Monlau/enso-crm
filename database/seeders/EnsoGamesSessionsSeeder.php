<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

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
                'data' => '...',
                'is_valid' => true,
            ],
            [
                'collection_game_id' => 2,
                'student_id' => 4,
                'data' => '...',
                'is_valid' => false,
            ],
        ];

        foreach ($gamesSessions as $session) {
            \DB::table('enso_games_sessions')->updateOrInsert(
                array_merge($session, ['played_at' => now()])
            );
        }
    }
}
