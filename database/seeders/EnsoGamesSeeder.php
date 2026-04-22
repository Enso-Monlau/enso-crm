<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class EnsoGamesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $games = [
            ['id' => 1, 'name' => 'Known Words', 'description' => 'Juego de selección en el que se presentan palabras reales mezcladas con pseudopalabras. El alumno debe marcar únicamente aquellas que reconoce como palabras existentes. La dificultad aumenta introduciendo pseudopalabras muy parecidas a palabras reales y variando la frecuencia léxica.', 'path' => 'language/KnownWords'],
            ['id' => 2, 'name' => 'Decisión Léxica', 'description' => 'Se presenta una palabra en pantalla durante un tiempo limitado. El alumno debe decidir rápidamente si es una palabra real o inventada. Se controlan variables como longitud, frecuencia y similitud ortográfica.', 'path' => 'language/LexicalDecision'],
            ['id' => 3, 'name' => '*RAN', 'description' => 'Se muestra una matriz de letras, números o símbolos que el alumno debe nombrar lo más rápido posible, normalmente en voz alta o mediante selección rápida. El orden es fijo y se mide la fluidez.', 'path' => 'tbd'],
            ['id' => 4, 'name' => 'Conciencia fonológica', 'description' => 'Conjunto de minijuegos donde el alumno debe identificar rimas, separar sonidos, sustituir fonemas o decidir si dos palabras suenan parecido. El formato es lúdico y progresivo.', 'path' => 'tbd'],
            ['id' => 5, 'name' => 'WordsBox', 'description' => 'Juego de arrastrar y soltar palabras dentro de un contenedor siguiendo una regla concreta. La regla puede variar: palabras que empiecen por una letra, que contengan un sonido, que pertenezcan a una categoría semántica o que cumplan una condición ortográfica. La dificultad se adapta aumentando el número de palabras, introduciendo distractores o reduciendo el tiempo.', 'path' => 'tbd'],
            ['id' => 6, 'name' => 'Atención selectiva visual', 'description' => 'Juego en el que el alumno debe identificar estímulos objetivo entre múltiples distractores visuales. Los estímulos pueden variar en forma, color, orientación o movimiento. La dificultad aumenta incrementando distractores, reduciendo el contraste o acelerando el ritmo.', 'path' => 'tbd'],
            ['id' => 7, 'name' => 'Atención selectiva auditiva', 'description' => 'Se presentan sonidos o palabras por audio y el alumno debe responder únicamente a un estímulo concreto, ignorando los demás. Puede incluir ruido de fondo o voces superpuestas.', 'path' => 'tbd'],
            ['id' => 8, 'name' => 'Atención sostenida', 'description' => 'Tarea larga, repetitiva y monótona en la que los estímulos objetivo aparecen de forma poco frecuente. No hay refuerzo constante, simulando situaciones reales de concentración prolongada.', 'path' => 'tbd'],
            ['id' => 9, 'name' => 'Go / No-Go', 'description' => 'El alumno debe responder rápidamente a estímulos permitidos y no responder a estímulos prohibidos. La proporción suele favorecer los estímulos “Go” para generar impulsividad.', 'path' => 'tbd'],
            ['id' => 10, 'name' => 'Stop Signal', 'description' => '', 'path' => 'tbd'],
            ['id' => 11, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
            ['id' => 5, 'name' => '', 'description' => '', 'path' => 'tbd'],
        ];

        foreach ($games as $game) {
            \DB::table('enso_games')->updateOrInsert(
                ['id' => $game['id']],
                array_merge($game, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
