<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class CourseFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre del curso
            'name' => fake()->catchPhrase(), 
            
            // Descripción del curso
            'description' => fake()->optional()->sentence(), 
            
            // Claves foráneas (Área formativa y Centro)
            'training_area_id' => fake()->numberBetween(1, 10), 
            'center_id' => fake()->numberBetween(1, 10), 
            
            // Código único del curso (ej. CUR-123)
            'code' => strtoupper(fake()->unique()->bothify('CUR-###')), 
            
            // Tipo de estudio
            'study_type' => fake()->randomElement(['Online', 'Presencial', 'Dual']), 
        ];
    }
}