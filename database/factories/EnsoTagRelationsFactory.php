<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoTagRelationsFactory extends Factory
{
    public function definition(): array
    {
        return [
            // ID de la etiqueta (tabla enso_tags)
            'tag_id' => fake()->numberBetween(1, 15), 
            
            // Nombre de la tabla a la que se le aplica la etiqueta
            'table_name' => fake()->randomElement(['enso_users', 'enso_games', 'enso_collections']), 
            
            // ID del registro en la tabla especificada arriba
            'fk_id' => fake()->numberBetween(1, 50), 
        ];
    }
}