<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoCollectionsGamesFactory extends Factory
{
    public function definition(): array
    {
        return [
            'collection_id' => fake()->numberBetween(1, 20), 
            'game_id' => fake()->numberBetween(1, 20), 
            
            // Errores mínimos y máximos permitidos en este juego para la colección
            'min_errors' => fake()->optional()->numberBetween(0, 2),
            'max_errors' => fake()->optional()->numberBetween(3, 10),
            
            // Tiempo mínimo y máximo esperado (en segundos o minutos, asumiendo segundos aquí)
            'min_time' => fake()->optional()->numberBetween(30, 60),
            'max_time' => fake()->optional()->numberBetween(120, 300),
        ];
    }
}