<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class CityFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre de la ciudad
            'name' => fake()->city(), 
            
            // ID de la provincia a la que pertenece
            'province_id' => fake()->numberBetween(1, 50), 
        ];
    }
}