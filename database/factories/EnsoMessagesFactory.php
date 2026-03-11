<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;
use App\Models\EnsoUser; // Importamos el modelo del usuario aquí arriba para no escribir tanto abajo

class EnsoMessageFactory extends Factory
{
    public function definition(): array
    {
        return [
            // 1. Remitente (sender_id):
            // Esto le dice a Laravel: "Si no te digo quién envía el mensaje, 
            // crea un usuario nuevo de prueba y usa su ID aquí".
            'sender_id' => EnsoUser::factory(),

            // 2. Asunto del mensaje (subject_message):
            // fake()->sentence(3) genera una frase falsa de aproximadamente 3 palabras.
            'subject_message' => fake()->sentence(3),

            // 3. Cuerpo del mensaje (body):
            // fake()->paragraphs(3, true) genera 3 párrafos de texto falso ("Lorem ipsum...").
            // El "true" hace que lo devuelva todo como un solo bloque de texto.
            'body' => fake()->paragraphs(3, true),

            // 4. Fecha de envío (sent_at):
            // fake()->boolean() tira una moneda al aire (verdadero o falso).
            // Si es verdadero (?), pone una fecha de este año. 
            // Si es falso (:), lo deja en "null" (vacío, simulando que es un borrador).
            'sent_at' => fake()->boolean() ? fake()->dateTimeThisYear() : null,
        ];
    }
}