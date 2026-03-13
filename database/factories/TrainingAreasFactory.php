<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class TrainingAreaFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre del área (ej. Informática, Salud)
            'name' => fake()->words(2, true), 
            
            // Breve descripción opcional
            'description' => fake()->optional()->sentence(), 
        ];
    }
}