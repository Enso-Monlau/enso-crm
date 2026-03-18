<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EmailFactory extends Factory
{
    public function definition(): array
    {
        $email = fake()->unique()->safeEmail();

        return [
            // ID del usuario dueño del email
            'user_id' => fake()->numberBetween(1, 50), 
            
            'email' => $email,
            
            // Hash único generado a partir del email (muy útil para verificaciones rápidas)
            'email_hash' => hash('sha256', $email), 
        ];
    }
}