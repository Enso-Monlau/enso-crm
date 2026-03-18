<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoRolesFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre del rol dentro del sistema ENSO (ej. Tutor, Alumno, Coordinador)
            'name' => fake()->unique()->word(), 
            
            // Descripción opcional de las capacidades del rol
            'description' => fake()->optional()->sentence(), 
        ];
    }
}