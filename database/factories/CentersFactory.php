<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class CenterFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre ficticio de la empresa/centro
            'name' => fake()->company(), 
            
            // Dirección completa
            'address' => fake()->address(), 
            
            // Genera un CIF válido simulado (1 letra y 8 números)
            'cif' => strtoupper(fake()->unique()->bothify('?########')), 
            
            // Código interno del centro (ej. CTR-1234)
            'center_code' => strtoupper(fake()->unique()->bothify('CTR-####')), 
        ];
    }
}