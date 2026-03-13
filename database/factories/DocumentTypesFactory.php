<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class DocumentTypeFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre completo del documento
            'name' => fake()->randomElement(['Documento Nacional de Identidad', 'Pasaporte', 'Número de Identidad de Extranjero']),
            
            // Abreviatura del documento
            'abbreviation' => fake()->randomElement(['DNI', 'PAS', 'NIE']), 
        ];
    }
}