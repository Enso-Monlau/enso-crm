<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoCollectionsGames;

class EnsoCollectionsGamesSeeder extends Seeder
{
    public function run(): void { EnsoCollectionsGames::factory(15)->create(); }
}