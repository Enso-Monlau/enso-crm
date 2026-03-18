<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use App\Models\UsersCourses;

class UsersCoursesSeeder extends Seeder
{
    public function run(): void
    {
        UsersCourses::factory(40)->create();
    }
}