<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoGameFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre único para el juego
            'name' => fake()->unique()->words(2, true), 
            
            'description' => fake()->optional()->paragraph(),
            
            // Ruta ficticia donde se alojaría el juego (ej. /games/math-blaster)
            'path' => '/games/' . fake()->slug(), 
        ];
    }
}