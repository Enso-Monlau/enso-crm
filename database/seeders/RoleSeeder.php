<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\Role; 

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        Role::factory(3)->create(); // Roles del sistema principal
    }
}