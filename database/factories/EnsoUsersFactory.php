<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

class EnsoUserFactory extends Factory
{

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            // external_user_id no tiene el indicador NN (Not Null), así que podemos dejarlo nulo o generar un número
            'external_user_id' => fake()->optional()->randomNumber(5), 
            
            // Asumiendo que tienes roles en tu sistema (ej. 1=Admin, 2=User). Ajusta estos números a tu lógica.
            'role_id' => fake()->numberBetween(1, 5), 
            
            // Genera una fuente de registro aleatoria (puedes cambiar las opciones según tu app)
            'source' => fake()->randomElement(['azure']),
            
            'email' => fake()->unique()->safeEmail(),
            'password' => static::$password ??= Hash::make('password'),
            
            // Usamos firstName porque los apellidos van en columnas separadas
            'name' => fake()->optional()->firstName(), 
            'last_name_1' => fake()->optional()->lastName(),
            'last_name_2' => fake()->optional()->lastName(), // optional() los 3 porque pueden venir de azure
            
            // Genera una fecha de nacimiento
            'birthdate' => fake()->date('Y-m-d', '-18 years'), 
            
            // Genera un texto simulando el formato de un DNI español (8 números y 1 letra)
            'dni' => strtoupper(fake()->unique()->bothify('########?')), 
        ];
    }
}