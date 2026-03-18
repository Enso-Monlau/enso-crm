<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class RoleFactory extends Factory
{
    public function definition(): array
    {
        return [
            // Nombre del rol
            'name' => fake()->unique()->word(), 
            
            // Descripción de lo que hace el rol
            'description' => fake()->optional()->sentence(), 
        ];
    }
}