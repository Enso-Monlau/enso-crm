<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoFileFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Propietario del archivo
            'owner_id' => fake()->optional()->numberBetween(1, 50), 
            
            // Nombre del archivo con extensión
            'name' => fake()->word() . '.pdf', 
            
            // Ruta de almacenamiento
            'path' => 'uploads/' . fake()->uuid() . '.pdf', 
            
            // Sistema polimórfico simulado (a qué tabla pertenece)
            'table_name' => fake()->randomElement(['enso_users', 'courses', 'enso_games']), 
            
            // ID del registro en la tabla anterior
            'fk_id' => fake()->numberBetween(1, 20), 
            
            // Tipo MIME del archivo
            'type' => 'application/pdf', 
        ];
    }
}