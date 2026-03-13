<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class CountryFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre del país, único para evitar duplicados en la DB
            'name' => fake()->unique()->country(), 
            
            // Código ISO de 2 o 3 letras (ej. ES, FRA)
            'iso_code' => strtoupper(fake()->unique()->lexify('???')), 
        ];
    }
}