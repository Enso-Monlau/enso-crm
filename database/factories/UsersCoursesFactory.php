<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class UsersCoursesFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => \App\Models\EnsoUser::factory(),
            'course_id' => \App\Models\Course::factory(),
            'status' => $this->faker->randomElement(['en_progreso', 'completado', 'pendiente']),
            'progress' => $this->faker->numberBetween(0, 100),
            'completed_at' => $this->faker->boolean() ? $this->faker->dateTimeThisYear : null,
        ];
    }
}