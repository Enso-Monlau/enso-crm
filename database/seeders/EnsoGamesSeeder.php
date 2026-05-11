<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Str;

class EnsoGamesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $games = [
            [
                'id' => 1,
                'name' => 'Known Words',
                'description' => 'Juego de selección en el que se presentan palabras reales mezcladas con pseudopalabras. El alumno debe marcar únicamente aquellas que reconoce como palabras existentes. La dificultad aumenta introduciendo pseudopalabras muy parecidas a palabras reales y variando la frecuencia léxica.',
                'category_id' => 1,
                'path' => 'language/KnownWords',
                'slug' => 'known-words'
            ],
            [
                'id' => 2,
                'name' => 'Decisión Léxica',
                'description' => 'Se presenta una palabra en pantalla durante un tiempo limitado. El alumno debe decidir rápidamente si es una palabra real o inventada. Se controlan variables como longitud, frecuencia y similitud ortográfica.',
                'category_id' => 1,
                'path' => 'language/LexicalDecision',
                'slug' => 'lexical-decision'
            ],
            [
                'id' => 3,
                'name' => 'RAN',
                'description' => 'Se muestra una matriz de letras, números o símbolos que el alumno debe nombrar lo más rápido posible, normalmente en voz alta o mediante selección rápida. El orden es fijo y se mide la fluidez.',
                'category_id' => 1,
                'path' => 'tbd',
                'slug' => 'ran'
            ],
            [
                'id' => 4,
                'name' => 'Conciencia fonológica',
                'description' => 'Conjunto de minijuegos donde el alumno debe identificar rimas, separar sonidos, sustituir fonemas o decidir si dos palabras suenan parecido. El formato es lúdico y progresivo.',
                'category_id' => 1,
                'path' => 'tbd',
                'slug' => 'phonological-awareness'
            ],
            [
                'id' => 5,
                'name' => 'WordsBox',
                'description' => 'Juego de arrastrar y soltar palabras dentro de un contenedor siguiendo una regla concreta. La regla puede variar: palabras que empiecen por una letra, que contengan un sonido, que pertenezcan a una categoría semántica o que cumplan una condición ortográfica. La dificultad se adapta aumentando el número de palabras, introduciendo distractores o reduciendo el tiempo.',
                'category_id' => 1,
                'path' => 'language/WordsBox',
                'slug' => 'words-box'
            ],
            [
                'id' => 6,
                'name' => 'Atención selectiva visual',
                'description' => 'Juego en el que el alumno debe identificar estímulos objetivo entre múltiples distractores visuales. Los estímulos pueden variar en forma, color, orientación o movimiento. La dificultad aumenta incrementando distractores, reduciendo el contraste o acelerando el ritmo.',
                'category_id' => 2,
                'path' => 'tbd',
                'slug' => 'selective-visual-attention'
            ],
            [
                'id' => 7,
                'name' => 'Atención selectiva auditiva',
                'description' => 'Se presentan sonidos o palabras por audio y el alumno debe responder únicamente a un estímulo concreto, ignorando los demás. Puede incluir ruido de fondo o voces superpuestas.',
                'category_id' => 2,
                'path' => 'tbd',
                'slug' => 'selective-auditory-attention'
            ],
            [
                'id' => 8,
                'name' => 'Atención sostenida',
                'description' => 'Tarea larga, repetitiva y monótona en la que los estímulos objetivo aparecen de forma poco frecuente. No hay refuerzo constante, simulando situaciones reales de concentración prolongada.',
                'category_id' => 2,
                'path' => 'attention/SustainedAttention',
                'slug' => 'sustained-attention'
            ],
            [
                'id' => 9,
                'name' => 'Go / No-Go',
                'description' => 'El alumno debe responder rápidamente a estímulos permitidos y no responder a estímulos prohibidos. La proporción suele favorecer los estímulos “Go” para generar impulsividad.',
                'category_id' => 2,
                'path' => 'attention/Gonogo',
                'slug' => 'go-no-go'
            ],
            [
                'id' => 10,
                'name' => 'Stop Signal',
                'description' => '',
                'category_id' => 2,
                'path' => 'tbd',
                'slug' => 'stop-signal'
            ],
            [
                'id' => 11,
                'name' => 'Visual Memory',
                'description' => 'Juego en el que se muestran objetos, símbolos o posiciones durante unos segundos. Posteriormente se ocultan y el alumno debe recordar su ubicación, forma o combinación. La dificultad aumenta añadiendo más elementos, reduciendo el tiempo de exposición o introduciendo distractores.',
                'category_id' => 3,
                'path' => 'tbd',
                'slug' => 'visual-memory'
            ],
            [
                'id' => 12,
                'name' => 'Reverse Sequence Memory',
                'description' => 'Se presenta una secuencia de estímulos (números, colores, sonidos o posiciones) y el alumno debe reproducirla en orden inverso. La longitud de la secuencia aumenta progresivamente.',
                'category_id' => 3,
                'path' => 'memory/ReverseSequence',
                'slug' => 'reverse-sequence'
            ],
            [
                'id' => 13,
                'name' => 'N-Back',
                'description' => 'Aparecen estímulos uno tras otro y el alumno debe indicar si el estímulo actual coincide con el presentado hace N posiciones atrás. Se puede trabajar con letras, números, sonidos o figuras.',
                'category_id' => 3,
                'path' => 'tbd',
                'slug' => 'n-back'
            ],
            [
                'id' => 14,
                'name' => 'Corsi visoespacial',
                'description' => 'Se iluminan secuencias de posiciones en una cuadrícula y el alumno debe reproducirlas en el mismo orden o en orden inverso. Es completamente no verbal.',
                'category_id' => 3,
                'path' => 'tbd',
                'slug' => 'corsi-visuospatial'
            ],
            [
                'id' => 15,
                'name' => 'Clasificación por regla oculta',
                'description' => 'Se presentan cartas u objetos que pueden clasificarse por distintos criterios posibles (color, forma, número, tamaño). El alumno recibe únicamente feedback de “correcto / incorrecto”, pero la regla no se explica y cambia sin aviso durante el juego.',
                'category_id' => 4,
                'path' => 'tbd',
                'slug' => 'hidden-rule-classification'
            ],
            [
                'id' => 16,
                'name' => 'Secuencias lógicas',
                'description' => 'El alumno debe completar secuencias numéricas, simbólicas o visuales descubriendo la regla que las gobierna. Las reglas pueden ser simples o combinadas.',
                'category_id' => 4,
                'path' => 'planning/LogicalSequences',
                'slug' => 'logical-sequences'
            ],
            [
                'id' => 17,
                'name' => 'Trail Making',
                'description' => 'Juego de unir elementos lo más rápido posible siguiendo una regla. En el nivel básico se sigue una secuencia simple; en el avanzado se alternan dos criterios.',
                'category_id' => 4,
                'path' => 'planning/TrailMaking',
                'slug' => 'trail-making'
            ],
            [
                'id' => 18,
                'name' => 'Torre de Hanoi',
                'description' => 'Juego de mover piezas entre columnas siguiendo reglas estrictas para alcanzar un objetivo en el menor número de movimientos posible.',
                'category_id' => 4,
                'path' => 'planning/TowerOfHanoi',
                'slug' => 'tower-of-hanoi'
            ],
            [
                'id' => 19,
                'name' => 'Ubongo',
                'description' => 'El alumno debe encajar un conjunto de piezas dentro de una forma objetivo. Las piezas pueden rotarse, pero no solaparse. El tiempo y la complejidad aumentan progresivamente.',
                'category_id' => 5,
                'path' => 'tbd',
                'slug' => 'ubongo'
            ],
            [
                'id' => 20,
                'name' => 'Cubo 3D',
                'description' => 'Se muestra un objeto tridimensional y varias opciones rotadas. El alumno debe identificar cuál corresponde al mismo objeto desde otra perspectiva.',
                'category_id' => 5,
                'path' => 'tbd',
                'slug' => '3d-cube'
            ],
            [
                'id' => 21,
                'name' => 'Figuras superpuestas',
                'description' => 'Se presenta una imagen compleja que contiene varias figuras superpuestas. El alumno debe identificar cuáles están presentes.',
                'category_id' => 5,
                'path' => 'tbd',
                'slug' => 'overlapping-figures'
            ],
            [
                'id' => 22,
                'name' => 'Búsqueda visual',
                'description' => 'Juego de localizar un estímulo objetivo entre muchos distractores, con o sin límite de tiempo. Puede incluir movimiento.',
                'category_id' => 5,
                'path' => 'tbd',
                'slug' => 'visual-search'
            ],
            [
                'id' => 23,
                'name' => 'Discriminación cromática',
                'description' => 'El alumno debe emparejar colores o identificar diferencias sutiles entre tonos similares.',
                'category_id' => 5,
                'path' => 'tbd',
                'slug' => 'color-discrimination'
            ],
            [
                'id' => 24,
                'name' => 'Eco rítmico',
                'description' => 'El alumno escucha un patrón rítmico breve y debe reproducirlo golpeando una tecla o conjunto de teclas. El ritmo puede ser simple o sincopado y aumentar progresivamente en longitud y complejidad.',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'rhythmic-echo'
            ],
            [
                'id' => 25,
                'name' => 'Secuencia melódica',
                'description' => 'Se reproduce una secuencia de notas y el alumno debe tocarla en el mismo orden. Puede realizarse en modo directo o inverso y con apoyo visual o solo auditivo.',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'melodic-sequence'
            ],
            [
                'id' => 26,
                'name' => 'Bimanual alterno',
                'description' => 'El alumno debe ejecutar patrones distintos con cada mano (por ejemplo, ritmo con la izquierda y melodía con la derecha).',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'alternating-bimanual'
            ],
            [
                'id' => 27,
                'name' => 'Inhibición musical',
                'description' => 'El alumno debe tocar una nota cuando aparece un estímulo, excepto cuando aparece una señal concreta que indica que debe inhibir la respuesta.',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'musical-inhibition'
            ],
            [
                'id' => 28,
                'name' => 'Cambio de regla musical',
                'description' => 'La regla de ejecución cambia sin avisar: tocar por color, luego por intervalo, luego por ritmo. El alumno debe adaptarse.',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'musical-rule-switching'
            ],
            [
                'id' => 29,
                'name' => 'Lectura musical rápida',
                'description' => 'Para alumnado con base musical. Identificar o tocar patrones sencillos a máxima velocidad.',
                'category_id' => 6,
                'path' => 'tbd',
                'slug' => 'rapid-musical-reading'
            ],
            [
                'id' => 30,
                'name' => 'Reconocimiento de voz y fluidez oral multilingüe',
                'description' => 'Juego basado en reconocimiento de voz en el que el alumno debe **decir palabras en voz alta** siguiendo una consigna concreta. El sistema reconoce, transcribe y valida las palabras pronunciadas.',
                'category_id' => 7,
                'path' => 'tbd',
                'slug' => 'voice-recognition-and-multilingual-oral-fluency'
            ],
        ];

        foreach ($games as $game) {
            \DB::table('enso_games')->updateOrInsert(
                ['id' => $game['id']],
                array_merge($game, ['created_at' => now(), 'updated_at' => now()])
            );
        }
    }
}
