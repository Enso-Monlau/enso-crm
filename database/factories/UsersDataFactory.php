<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class UserDataFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->firstName(),
            'last_name_1' => fake()->lastName(),
            'last_name_2' => fake()->optional()->lastName(),
            
            // Fecha de nacimiento para mayores de edad
            'birthdate' => fake()->date('Y-m-d', '-18 years'), 
            
            // DNI aleatorio
            'dni' => strtoupper(fake()->unique()->bothify('########?')), 
            
            'address' => fake()->address(),
            'postal_code' => fake()->postcode(),
            'phone_number' => fake()->phoneNumber(),
            
            // Relaciones
            'user_id' => fake()->unique()->numberBetween(1, 50), // Un usuario solo debería tener un user_data
            'city_id' => fake()->numberBetween(1, 50),
            'document_type_id' => fake()->numberBetween(1, 3),
            
            // Coordenadas opcionales
            'lat' => fake()->optional()->latitude(),
            'lon' => fake()->optional()->longitude(),
        ];
    }
}