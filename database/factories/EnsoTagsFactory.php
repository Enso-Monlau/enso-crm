<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoTagFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre de la etiqueta (ej. "Urgente", "Revisado")
            'name' => fake()->optional()->word(), 
            
            // Color en formato Hexadecimal (ej. #FF5733)
            'color' => fake()->optional()->hexColor(), 
        ];
    }
}