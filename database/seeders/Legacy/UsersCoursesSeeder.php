<?php

namespace Database\Seeders\Legacy;

use App\Models\User;
use App\Models\Course;
use App\Models\UserCourse;
use Illuminate\Database\Seeder;

class UsersCoursesSeeder extends Seeder
{
    public function run(): void
    {
        /** Legacy Roles */
        $admin = 1;
        $profe = 2;
        $alum = 3;

        /** Users Courses */
        $relations = [
            'A002' => [
                'course_code' => 'ASIX',
                'role_id' => $profe,
                'year_level' => 2,
            ],
            'A003' => [
                'course_code' => 'SMX',
                'role_id' => $alum,
                'year_level' => 1,
            ],
            'A004' => [
                'course_code' => 'DAW',
                'role_id' => $alum,
                'year_level' => 2,
            ],
            'A005' => [
                'course_code' => 'DAM',
                'role_id' => $alum,
                'year_level' => 2,
            ],
        ];

        foreach ($relations as $identifier => $info) {
            $user = User::where('identifier', $identifier)->first();

            if (!$user) {
                continue;
            }

            $course = Course::where('code', $info['course_code'])->first();

            if (!$course) {
                continue;
            }

            $payload = [
                'academic_course' => '2024-2025',
                'role_id' => $info['role_id'],
                'year_level' => $info['year_level'],
                'is_withdrawn' => false,
            ];

            UserCourse::firstOrCreate(
                [
                    'user_id' => $user->id,
                    'course_id' => $course->id,
                    'academic_course' => $payload['academic_course'],
                ],
                $payload
            );
        }
    }
}
