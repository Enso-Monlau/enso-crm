<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class EnsoAppointmentsFactory extends Factory
{
    public function definition(): array
    {
        // Genera una fecha/hora de inicio en el futuro próximo
        $start = fake()->dateTimeBetween('now', '+2 weeks');
        
        // La fecha de fin es 1 hora después del inicio
        $end = (clone $start)->modify('+1 hour');

        return [
            // Título o motivo de la cita
            'title' => fake()->optional()->sentence(3), 
            
            'start_time' => $start,
            'end_time' => $end,
            
            // ID del evento si está sincronizado con Outlook
            'outlook_event_id' => fake()->optional()->uuid(), 
        ];
    }
}