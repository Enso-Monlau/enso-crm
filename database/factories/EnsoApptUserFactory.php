<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoApptUserFactory extends Factory
{
    public function definition(): array
    {
        return [
            // ID de la cita (appointment)
            'appt_id' => fake()->optional()->numberBetween(1, 20), 
            
            // ID del usuario que asiste a la cita
            'user_id' => fake()->optional()->numberBetween(1, 50), 
        ];
    }
}