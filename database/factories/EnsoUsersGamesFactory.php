<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoUsersGamesFactory extends Factory
{
    public function definition(): array
    {
        return [
            'game_id' => fake()->numberBetween(1, 20), 
            'student_id' => fake()->numberBetween(1, 50), 
            
            // Cantidad de errores que cometió el alumno
            'num_errors' => fake()->optional()->numberBetween(0, 5), 
            
            // Duración de la partida (ej. en segundos)
            'duration' => fake()->optional()->numberBetween(45, 200), 
            
            // Cuándo se jugó
            'played_at' => fake()->optional()->dateTimeThisMonth(), 
        ];
    }
}