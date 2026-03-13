<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoSopTrackingFactory extends Factory
{
    public function definition(): array
    {
        return [
            // ID del estudiante al que se le hace el seguimiento
            'student_id' => fake()->optional()->numberBetween(1, 50), 
            
            // Fecha en la que se realizó el seguimiento
            'tracking_date' => fake()->optional()->dateTimeThisYear(), 
            
            // Notas o conclusiones del seguimiento
            'notes' => fake()->optional()->paragraph(), 
        ];
    }
}