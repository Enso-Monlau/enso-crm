<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoTutorStudentFactory extends Factory
{
    public function definition(): array
    {
        return [
            // ID del alumno
            'student_id' => fake()->numberBetween(1, 50), 
            
            // ID del tutor asignado
            'tutor_id' => fake()->numberBetween(1, 10), 
            
            // Tipo de relación (ej. 'Principal', 'Apoyo', 'Sustituto')
            'relationship_type' => fake()->randomElement(['Principal', 'Apoyo']), 
        ];
    }
}