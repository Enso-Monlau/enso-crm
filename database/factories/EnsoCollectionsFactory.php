<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoCollectionFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre de la colección de juegos
            'name' => fake()->sentence(3), 
            
            'description' => fake()->optional()->text(),
            
            // Curso al que pertenece la colección
            'course_id' => fake()->optional()->numberBetween(1, 10), 
            
            // Fecha límite de entrega/completado (en el futuro)
            'due_date' => fake()->optional()->dateTimeBetween('now', '+6 months'), 
        ];
    }
}