<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoMessageFactory extends Factory
{
    public function definition(): array
    {
        return [
            // ID de quien envía el mensaje
            'sender_id' => fake()->optional()->numberBetween(1, 50), 
            
            // Asunto del mensaje
            'subject_message' => fake()->optional()->sentence(), 
            
            // Contenido del mensaje
            'body' => fake()->optional()->paragraph(), 
            
            // Fecha en la que fue enviado (reciente)
            'sent_at' => fake()->optional()->dateTimeThisMonth(), 
        ];
    }
}