<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class ProvinceFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre de la provincia o estado
            'name' => fake()->state(), 
            
            // ID del país al que pertenece
            'country_id' => fake()->numberBetween(1, 10), 
        ];
    }
}