<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class EnsoGamesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $games = [
            [
                'name' => 'WordsBox',
                'description' => 'WordsBox es un juego de atención y memoria semántica en el que el usuario debe identificar las 3 palabras que pertenecen a una categoría entre 6 opciones con distractores. El sistema mide aciertos, errores y precisión a lo largo de 10 rondas cronometradas de 30 segundos cada una.',
                'category_id' => 1,
                'path' => 'language/WordsBox',
                'slug' => 'words-box',
                'icon' => 'Box',
                'color' => '#3b82f6',
            ],
            [
                'name' => 'Known Words',
                'description' => 'KnownWords es un juego de reconocimiento léxico en el que el usuario debe identificar las palabras reales en español dentro de un conjunto que mezcla palabras verdaderas con pseudopalabras inventadas. El sistema mide aciertos, errores y tiempo de respuesta a lo largo de 5 rondas cronometradas de 20 segundos cada una.',
                'category_id' => 1,
                'path' => 'language/KnownWords',
                'slug' => 'known-words',
                'icon' => 'BookOpen',
                'color' => '#6366f1',
            ],
            [
                'name' => 'Decisión Léxica',
                'description' => 'Decisión Léxica es un juego de velocidad de procesamiento lingüístico en el que el usuario debe clasificar cada palabra que aparece en pantalla como real o inventada en menos de 2 segundos. El sistema mide precisión, tiempo de reacción y errores diferenciando entre palabras de alta y baja frecuencia a lo largo de 20 estímulos.',
                'category_id' => 1,
                'path' => 'language/LexicalDecision',
                'slug' => 'lexical-decision',
                'icon' => 'Zap',
                'color' => '#eab308',
            ],
            [
                'name' => 'Conciencia fonológica',
                'description' => 'Conciencia Fonológica es un juego de procesamiento del lenguaje en el que el usuario debe responder preguntas sobre los sonidos de las palabras: si riman, cuántas sílabas tienen, cómo suenan o qué ocurre al sustituir un fonema. El sistema mide aciertos, errores y tiempo de respuesta por tipo de tarea a lo largo de 12 rondas cronometradas de 20 segundos cada una.',
                'category_id' => 1,
                'path' => 'language/PhonologicAwarness',
                'slug' => 'phonological-awareness',
                'icon' => 'Ear',
                'color' => '#a855f7',
            ],
            [
                'name' => 'Go / No-Go',
                'description' => 'Go / No-Go es un juego de control inhibitorio en el que el usuario debe pulsar al ver un círculo verde e inhibir la respuesta al ver uno rojo. El sistema mide aciertos, errores de comisión e inhibición, y tiempo de reacción a lo largo de 40 estímulos en 90 segundos.',
                'category_id' => 2,
                'path' => 'attention/Gonogo',
                'slug' => 'go-no-go',
                'icon' => 'Target',
                'color' => '#22c55e',
            ],
            [
                'name' => 'Atención sostenida',
                'description' => 'Atención Sostenida es un juego de vigilancia continua en el que el usuario debe pulsar únicamente cuando aparece la letra X entre una secuencia de letras aleatorias. El sistema mide aciertos, omisiones, falsas alarmas y tiempo de reacción a lo largo de 3 minutos, analizando también cómo varía el rendimiento por bloques.',
                'category_id' => 2,
                'path' => 'attention/SustainedAttention',
                'slug' => 'sustained-attention',
                'icon' => 'Eye',
                'color' => '#14b8a6',
            ],
            [
                'name' => 'Stop Signal',
                'description' => 'Stop Signal es un juego de inhibición de respuesta en el que el usuario debe pulsar al ver un círculo verde pero frenar si aparece una señal de stop encima. El sistema ajusta dinámicamente la dificultad según el rendimiento y mide aciertos, fallos de inhibición, omisiones y tiempo de reacción a lo largo de 40 ensayos en 2 minutos.',
                'category_id' => 2,
                'path' => 'attention/StopSignal',
                'slug' => 'stop-signal',
                'icon' => 'Flag',
                'color' => '#ef4444',
            ],
            [
                'name' => 'Atención selectiva auditiva',
                'description' => 'Atención Selectiva Auditiva es un juego de escucha activa en el que el usuario debe pulsar únicamente cuando oye la palabra "casa" entre una secuencia de palabras similares. La dificultad aumenta progresivamente añadiendo ruido de fondo en la segunda mitad y acelerando el habla, mientras el sistema mide aciertos, omisiones, comisiones y tiempo de reacción a lo largo de 20 estímulos.',
                'category_id' => 2,
                'path' => 'attention/AuditoryAttention',
                'slug' => 'auditory-attention',
                'icon' => 'Radar',
                'color' => '#f97316',
            ],
            [
                'name' => 'Atención selectiva visual',
                'description' => 'Atención Selectiva Visual es un juego de discriminación visual en el que el usuario debe pulsar únicamente al ver un círculo azul entre figuras de distintas formas y colores. La dificultad aumenta progresivamente reduciendo el tiempo de exposición, mientras el sistema mide aciertos, omisiones, comisiones y tiempo de reacción a lo largo de 20 estímulos.',
                'category_id' => 2,
                'path' => 'attention/VisualAttention',
                'slug' => 'visual-attention',
                'icon' => 'Crosshair',
                'color' => '#06b6d4',
            ],
            [
                'name' => 'Reverse Sequence Memory',
                'description' => 'Reverse Sequence Memory es un juego de memoria de trabajo en el que el usuario observa una secuencia de posiciones en una cuadrícula 3×3 y debe reproducirla en orden inverso. La longitud de la secuencia aumenta o disminuye según el rendimiento, y el sistema mide precisión, errores de orden y longitud máxima alcanzada en 90 segundos.',
                'category_id' => 3,
                'path' => 'memory/ReverseSequence',
                'slug' => 'reverse-sequence',
                'icon' => 'Grid3X3',
                'color' => '#8b5cf6',
            ],
            [
                'name' => 'Visual Memory',
                'description' => 'Visual Memory es un juego de memoria espacial en el que el usuario debe recordar la posición de varios símbolos en una cuadrícula 4×4 que aparecen brevemente y luego desaparecen. El sistema mide aciertos, errores espaciales y tiempo de respuesta a lo largo de 10 rondas con dificultad creciente.',
                'category_id' => 3,
                'path' => 'memory/VisualMemory',
                'slug' => 'visual-memory',
                'icon' => 'Brain',
                'color' => '#ec4899',
            ],
            [
                'name' => 'Torre de Hanoi',
                'description' => 'Torre de Hanoi es un juego de planificación y control ejecutivo en el que el usuario debe mover 4 discos de la torre origen a la torre destino sin colocar nunca un disco grande sobre uno pequeño. El sistema mide movimientos totales, movimientos extra respecto al óptimo, reintentos y eficiencia estratégica en un límite de 3 minutos.',
                'category_id' => 4,
                'path' => 'planning/TowerOfHanoi',
                'slug' => 'tower-of-hanoi',
                'icon' => 'Layers',
                'color' => '#f59e0b',
            ],
            [
                'name' => 'Secuencias lógicas',
                'description' => 'Secuencias Lógicas es un juego de razonamiento numérico en el que el usuario debe descubrir el patrón oculto de una serie de números y escribir el siguiente. La dificultad aumenta progresivamente incorporando reglas dobles, y el sistema mide aciertos, errores por tipo de regla e intentos necesarios a lo largo de 8 rondas cronometradas de 40 segundos.',
                'category_id' => 4,
                'path' => 'planning/LogicalSequences',
                'slug' => 'logical-sequences',
                'icon' => 'Sigma',
                'color' => '#84cc16',
            ],
            [
                'name' => 'Trail Making',
                'description' => 'Trail Making es un juego de velocidad de procesamiento y flexibilidad cognitiva en el que el usuario debe conectar nodos en orden lo más rápido posible: primero solo números, luego alternando número y letra. El sistema mide tiempo de ejecución, errores y el coste cognitivo del cambio de regla entre los dos niveles.',
                'category_id' => 4,
                'path' => 'planning/TrailMaking',
                'slug' => 'trail-making',
                'icon' => 'Compass',
                'color' => '#10b981',
            ],
            [
                'name' => 'Clasificación por regla oculta',
                'description' => 'Clasificación por Regla Oculta es un juego de función ejecutiva inspirado en el Wisconsin Card Sorting Test en el que el usuario debe descubrir por ensayo y error la regla para clasificar cartas (color, forma o cantidad) sin que nadie se la diga, y adaptarse cuando la regla cambia sin aviso. El sistema mide aciertos, errores perseverativos y reglas descubiertas a lo largo de 24 intentos.',
                'category_id' => 4,
                'path' => 'planning/HiddenRule',
                'slug' => 'hidden-rule',
                'icon' => 'Shapes',
                'color' => '#0ea5e9',
            ],
            [
                'name' => 'Ubongo',
                'description' => 'Ubongo es un juego de razonamiento espacial en el que el usuario debe encajar piezas tipo tetromino dentro de una zona delimitada en un tablero, pudiendo rotarlas antes de colocarlas. El sistema mide rondas resueltas, intentos, rotaciones y tiempo empleado a lo largo de 6 niveles de dificultad creciente.',
                'category_id' => 5,
                'path' => 'visuospatial/Ubongo',
                'slug' => 'ubongo',
                'icon' => 'Puzzle',
                'color' => '#f43f5e',
            ],
            [
                'name' => 'Discriminación cromática',
                'description' => 'Discriminación de Color es un juego de percepción visual en el que el usuario debe identificar cuál de cuatro tonos es idéntico al color modelo en 8 segundos. La diferencia entre opciones se reduce progresivamente, y el sistema mide aciertos, errores por familia de color y tiempo de respuesta a lo largo de 12 preguntas.',
                'category_id' => 5,
                'path' => 'visuospatial/ColorDiscrimination',
                'slug' => 'color-discrimination',
                'icon' => 'Diamond',
                'color' => '#d946ef',
            ],
            [
                'name' => 'Figuras superpuestas',
                'description' => 'Figuras Superpuestas es un juego de discriminación visual en el que el usuario debe reconocer figuras geométricas que se solapan entre sí formando composiciones complejas. El sistema evalúa la capacidad de separar visualmente formas entrelazadas, registrando aciertos, omisiones y confusiones a lo largo de 4 escenas de dificultad progresiva con 20 segundos por escena.',
                'category_id' => 5,
                'path' => 'visuospatial/OverlappedFigures',
                'slug' => 'overlapped-figures',
                'icon' => 'Blocks',
                'color' => '#fb923c',
            ],
            [
                'name' => 'Búsqueda visual',
                'description' => 'Atención Selectiva es un juego de búsqueda visual en entorno tridimensional en el que el usuario debe localizar y hacer clic sobre una esfera roja camuflada entre cubos azules en movimiento. El sistema evalúa la velocidad de respuesta, las omisiones y el índice de fatiga cognitiva a lo largo de 8 rondas de dificultad creciente con 10 segundos por ronda.',
                'category_id' => 5,
                'path' => 'visuospatial/VisualSearch',
                'slug' => 'visual-search',
                'icon' => 'Telescope',
                'color' => '#dc2626',
            ],
            [
                'name' => 'Eco rítmico',
                'description' => 'Eco Rítmico es un juego de memoria auditiva y reproducción rítmica en el que el usuario escucha un patrón de golpes y debe reproducirlo pulsando un botón en el mismo ritmo. El sistema evalúa la precisión temporal, los errores de omisión y la latencia de inicio a lo largo de 10 rondas de complejidad creciente.',
                'category_id' => 6,
                'path' => 'musicals/RhythmMemory',
                'slug' => 'rhythm-memory',
                'icon' => 'Music',
                'color' => '#7c3aed',
            ],
            [
                'name' => 'Secuencia melódica',
                'description' => 'Secuencia Melódica es un juego de memoria musical en el que el usuario escucha una secuencia de notas y debe reproducirla pulsando las teclas correspondientes en el orden correcto. En niveles avanzados la secuencia debe repetirse en orden inverso. El sistema evalúa notas correctas, errores de orden y la diferencia de rendimiento entre modalidad directa e inversa a lo largo de 12 rondas.',
                'category_id' => 6,
                'path' => 'musicals/MelodicSequence',
                'slug' => 'melodic-sequence',
                'icon' => 'HeartPulse',
                'color' => '#4f46e5',
            ],
        ];

        foreach ($games as $game) {
            DB::table('enso_games')->updateOrInsert(
                ['slug' => $game['slug']],
                array_merge($game, ['updated_at' => now(), 'created_at' => now()])
            );
        }
    }
}
