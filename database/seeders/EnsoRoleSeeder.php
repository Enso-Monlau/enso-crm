<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\EnsoRole;

class EnsoRoleSeeder extends Seeder
{
    public function run(): void
    {
        EnsoRole::factory(3)->create(); // Roles de Enso
    }
}