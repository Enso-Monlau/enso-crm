<?php

namespace Database\Seeders;

use App\Services\RiskCalculatorService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Datos ricos de desarrollo: colecciones amplias, sesiones de juego variadas,
 * conversaciones de chat y seguimiento SOP detallado.
 *
 * Idempotente. Requiere EnsoDevDataSeeder ejecutado previamente.
 * Ejecutar: php artisan db:seed --class=EnsoRichDataSeeder
 */
class EnsoRichDataSeeder extends Seeder
{
    public function run(): void
    {
        // ── IDs de usuarios ──────────────────────────────────────────────────
        $uid = fn(string $email) => DB::table('enso_users')->where('email', $email)->value('id');

        $sopId = $uid('sop@enso.local');

        $s = [
            1  => $uid('student@enso.local'),
            2  => $uid('student2@enso.local'),
            3  => $uid('student3@enso.local'),
            4  => $uid('student4@enso.local'),
            5  => $uid('student5@enso.local'),
            6  => $uid('student6@enso.local'),
            7  => $uid('student7@enso.local'),
            8  => $uid('student8@enso.local'),
            9  => $uid('student9@enso.local'),
            10 => $uid('student10@enso.local'),
        ];

        if (!$sopId || !$s[1]) {
            $this->command->error('Usuarios base no encontrados. Ejecuta primero EnsoDevDataSeeder.');
            return;
        }

        $gameId = fn(string $name) => DB::table('enso_games')->where('name', $name)->value('id');
        $groupId = fn(string $name) => DB::table('enso_groups')->where('name', $name)->value('id');

        // ── 1. Nuevas colecciones ─────────────────────────────────────────────
        $collections = [
            [
                'name'        => 'Memòria i Planificació – Primavera 2026',
                'description' => "Col·lecció centrada en memòria de treball i funcions executives.\nAdreçada a alumnes de 1r ESO i grup de seguiment SOP.",
                'due_date'    => '2026-07-15 23:59:59',
                'groups'      => ['1r ESO A', 'Seguiment SOP'],
                'individuals' => [],
                'games'       => [
                    ['Reverse Sequence Memory', 90, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>4,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>180,'minErrors'=>2,'maxErrors'=>3],
                        ['level'=>'bajo',  'minTime'=>181, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Visual Memory', 60, [
                        ['level'=>'bajo',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>4,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>150,'minErrors'=>2,'maxErrors'=>3],
                        ['level'=>'alto',  'minTime'=>151, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Torre de Hanoi', 100, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>120,'minErrors'=>5,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>121, 'maxTime'=>360,'minErrors'=>2,'maxErrors'=>4],
                        ['level'=>'bajo',  'minTime'=>361, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Trail Making', 80, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>90, 'minErrors'=>4,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>91,  'maxTime'=>240,'minErrors'=>1,'maxErrors'=>3],
                        ['level'=>'bajo',  'minTime'=>241, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>0],
                    ]],
                    ['Secuencias lógicas', 70, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>4,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>200,'minErrors'=>1,'maxErrors'=>3],
                        ['level'=>'bajo',  'minTime'=>201, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>0],
                    ]],
                ],
            ],
            [
                'name'        => 'Lenguaje Intensivo – FP 2026',
                'description' => "Activitats de processament del llenguatge per a alumnes de cicles formatius.\nÈmfasi en velocitat i precisió lèxica.",
                'due_date'    => '2026-06-30 23:59:59',
                'groups'      => ['1r FP DAW', '2n ESO B'],
                'individuals' => [],
                'games'       => [
                    ['WordsBox', 50, [
                        ['level'=>'bajo',  'minTime'=>null,'maxTime'=>30, 'minErrors'=>5,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>31,  'maxTime'=>90, 'minErrors'=>2,'maxErrors'=>4],
                        ['level'=>'alto',  'minTime'=>91,  'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Known Words', 55, [
                        ['level'=>'bajo',  'minTime'=>null,'maxTime'=>45, 'minErrors'=>5,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>46,  'maxTime'=>120,'minErrors'=>2,'maxErrors'=>4],
                        ['level'=>'alto',  'minTime'=>121, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Decisión Léxica', 65, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>5,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>180,'minErrors'=>2,'maxErrors'=>4],
                        ['level'=>'bajo',  'minTime'=>181, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Conciencia fonológica', 70, [
                        ['level'=>'bajo',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>4,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>180,'minErrors'=>1,'maxErrors'=>3],
                        ['level'=>'alto',  'minTime'=>181, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>0],
                    ]],
                ],
            ],
            [
                'name'        => 'Seguiment Individual – Neus Vidal',
                'description' => "Col·lecció personalitzada d'atenció i control inhibitori.\nSeguiment individual intensiu gestionat per Laura Fernández (SOP).",
                'due_date'    => '2026-07-01 23:59:59',
                'groups'      => [],
                'individuals' => ['student2@enso.local'],
                'games'       => [
                    ['Go / No-Go', 75, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>5,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>180,'minErrors'=>2,'maxErrors'=>4],
                        ['level'=>'bajo',  'minTime'=>181, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Stop Signal', 80, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>90, 'minErrors'=>6,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>91,  'maxTime'=>240,'minErrors'=>2,'maxErrors'=>5],
                        ['level'=>'bajo',  'minTime'=>241, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                    ['Atención sostenida', 70, [
                        ['level'=>'alto',  'minTime'=>null,'maxTime'=>60, 'minErrors'=>6,'maxErrors'=>null],
                        ['level'=>'medio', 'minTime'=>61,  'maxTime'=>180,'minErrors'=>2,'maxErrors'=>5],
                        ['level'=>'bajo',  'minTime'=>181, 'maxTime'=>null,'minErrors'=>0,'maxErrors'=>1],
                    ]],
                ],
            ],
        ];

        foreach ($collections as $colData) {
            DB::table('enso_collections')->updateOrInsert(
                ['name' => $colData['name']],
                [
                    'description' => $colData['description'],
                    'due_date'    => $colData['due_date'],
                    'created_at'  => now(),
                    'updated_at'  => now(),
                ]
            );

            $col = DB::table('enso_collections')->where('name', $colData['name'])->first();

            foreach ($colData['groups'] as $grpName) {
                $grpId = $groupId($grpName);
                if ($grpId) {
                    DB::table('enso_collections_groups')->updateOrInsert(
                        ['collection_id' => $col->id, 'group_id' => $grpId],
                        ['created_at' => now(), 'updated_at' => now()]
                    );
                }
            }

            foreach ($colData['individuals'] as $email) {
                $userId = $uid($email);
                if ($userId) {
                    try {
                        DB::table('enso_users_collections')->updateOrInsert(
                            ['collection_id' => $col->id, 'user_id' => $userId],
                            ['created_at' => now(), 'updated_at' => now()]
                        );
                    } catch (\Exception $e) {
                        $this->command->warn("Individual assignment failed ({$email}): " . $e->getMessage());
                    }
                }
            }

            foreach ($colData['games'] as [$gameName, $xp, $riskRules]) {
                $gId = $gameId($gameName);
                if (!$gId) {
                    $this->command->warn("Juego no encontrado: {$gameName}");
                    continue;
                }
                DB::table('enso_collections_games')->updateOrInsert(
                    ['collection_id' => $col->id, 'game_id' => $gId],
                    ['xp' => $xp, 'risk_rules' => json_encode($riskRules), 'created_at' => now(), 'updated_at' => now()]
                );
            }
        }

        // ── 2. Sesiones de juego ──────────────────────────────────────────────
        $cgId = function (string $colName, string $gameName) use ($gameId): ?int {
            $col = DB::table('enso_collections')->where('name', $colName)->first();
            $gId = $gameId($gameName);
            if (!$col || !$gId) return null;
            return DB::table('enso_collections_games')
                ->where('collection_id', $col->id)
                ->where('game_id', $gId)
                ->value('id');
        };

        $sessions = [
            // ── Colección Abril 2026 ───────────────────────────────────────────
            // student@enso.local ya tiene Known Words + Go/No-Go → añadimos Visual Memory
            ['col'=>'Colección Abril 2026', 'game'=>'Visual Memory',     'sid'=>$s[1],  'days'=>10, 'type'=>'visualMemory', 'q'=>'good'],

            // Neus (student2) – ansiosa, baja atención
            ['col'=>'Colección Abril 2026', 'game'=>'Known Words',       'sid'=>$s[2],  'days'=>28, 'type'=>'knownWords',   'q'=>'poor'],
            ['col'=>'Colección Abril 2026', 'game'=>'Go / No-Go',        'sid'=>$s[2],  'days'=>25, 'type'=>'goNoGo',       'q'=>'poor'],
            ['col'=>'Colección Abril 2026', 'game'=>'Visual Memory',     'sid'=>$s[2],  'days'=>20, 'type'=>'visualMemory', 'q'=>'medium'],

            // Pau (student3) – media
            ['col'=>'Colección Abril 2026', 'game'=>'Known Words',       'sid'=>$s[3],  'days'=>21, 'type'=>'knownWords',   'q'=>'good'],
            ['col'=>'Colección Abril 2026', 'game'=>'Atención sostenida','sid'=>$s[3],  'days'=>18, 'type'=>'sostenida',    'q'=>'medium'],

            // Clàudia (student4) – buena
            ['col'=>'Colección Abril 2026', 'game'=>'Go / No-Go',        'sid'=>$s[4],  'days'=>15, 'type'=>'goNoGo',       'q'=>'good'],
            ['col'=>'Colección Abril 2026', 'game'=>'Known Words',        'sid'=>$s[4],  'days'=>14, 'type'=>'knownWords',   'q'=>'good'],

            // Marc (student5) – baja atención
            ['col'=>'Colección Abril 2026', 'game'=>'Known Words',       'sid'=>$s[5],  'days'=>35, 'type'=>'knownWords',   'q'=>'medium'],
            ['col'=>'Colección Abril 2026', 'game'=>'Go / No-Go',        'sid'=>$s[5],  'days'=>30, 'type'=>'goNoGo',       'q'=>'poor'],
            ['col'=>'Colección Abril 2026', 'game'=>'Visual Memory',     'sid'=>$s[5],  'days'=>22, 'type'=>'visualMemory', 'q'=>'medium'],
            ['col'=>'Colección Abril 2026', 'game'=>'Atención sostenida','sid'=>$s[5],  'days'=>20, 'type'=>'sostenida',    'q'=>'poor'],

            // Sara (student6)
            ['col'=>'Colección Abril 2026', 'game'=>'Known Words',       'sid'=>$s[6],  'days'=>26, 'type'=>'knownWords',   'q'=>'good'],

            // ── Memòria i Planificació ─────────────────────────────────────────
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Reverse Sequence Memory','sid'=>$s[1], 'days'=>8,  'type'=>'reverseSequence','q'=>'good'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Trail Making',           'sid'=>$s[1], 'days'=>5,  'type'=>'trailMaking',    'q'=>'good'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Torre de Hanoi',         'sid'=>$s[1], 'days'=>3,  'type'=>'torreHanoi',     'q'=>'good'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Reverse Sequence Memory','sid'=>$s[2], 'days'=>16, 'type'=>'reverseSequence','q'=>'poor'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Torre de Hanoi',         'sid'=>$s[2], 'days'=>13, 'type'=>'torreHanoi',     'q'=>'medium'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Torre de Hanoi',         'sid'=>$s[3], 'days'=>19, 'type'=>'torreHanoi',     'q'=>'medium'],
            ['col'=>'Memòria i Planificació – Primavera 2026', 'game'=>'Visual Memory',          'sid'=>$s[3], 'days'=>16, 'type'=>'visualMemory',   'q'=>'good'],

            // ── Lenguaje Intensivo ─────────────────────────────────────────────
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'WordsBox',              'sid'=>$s[8],  'days'=>12, 'type'=>'wordsBox',        'q'=>'good'],
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'Known Words',           'sid'=>$s[8],  'days'=>10, 'type'=>'knownWords',      'q'=>'good'],
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'WordsBox',              'sid'=>$s[9],  'days'=>18, 'type'=>'wordsBox',        'q'=>'medium'],
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'Decisión Léxica',       'sid'=>$s[9],  'days'=>15, 'type'=>'lexicalDecision', 'q'=>'medium'],
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'Known Words',           'sid'=>$s[10], 'days'=>14, 'type'=>'knownWords',      'q'=>'good'],
            ['col'=>'Lenguaje Intensivo – FP 2026', 'game'=>'Conciencia fonológica', 'sid'=>$s[10], 'days'=>11, 'type'=>'fonologica',      'q'=>'good'],

            // ── Seguiment Individual Neus ──────────────────────────────────────
            ['col'=>'Seguiment Individual – Neus Vidal', 'game'=>'Go / No-Go',        'sid'=>$s[2], 'days'=>12, 'type'=>'goNoGo',    'q'=>'poor'],
            ['col'=>'Seguiment Individual – Neus Vidal', 'game'=>'Stop Signal',       'sid'=>$s[2], 'days'=>9,  'type'=>'stopSignal','q'=>'poor'],
            ['col'=>'Seguiment Individual – Neus Vidal', 'game'=>'Atención sostenida','sid'=>$s[2], 'days'=>6,  'type'=>'sostenida', 'q'=>'medium'],
        ];

        $sessionCount    = 0;
        $studentsPlayed  = [];

        foreach ($sessions as $sess) {
            if (!$sess['sid']) continue;
            $cgIdVal = $cgId($sess['col'], $sess['game']);
            if (!$cgIdVal) {
                $this->command->warn("collection_game no encontrado: {$sess['col']} / {$sess['game']}");
                continue;
            }
            DB::table('enso_games_sessions')->updateOrInsert(
                ['collection_game_id' => $cgIdVal, 'student_id' => $sess['sid']],
                [
                    'data'      => json_encode($this->generateData($sess['type'], $sess['q'])),
                    'is_valid'  => true,
                    'played_at' => now()->subDays($sess['days']),
                ]
            );
            $studentsPlayed[$sess['sid']] = true;
            $sessionCount++;
        }

        // Recalcular nivel de riesgo cognitivo para cada alumno con sesiones nuevas
        $riskCalculator = new RiskCalculatorService();
        foreach (array_keys($studentsPlayed) as $studentId) {
            $riskCalculator->compute($studentId);
        }

        // ── 3. Support requests + chat ────────────────────────────────────────
        $conversations = [
            [
                'student'       => $s[2],
                'sop'           => $sopId,
                'requested_by'  => 'student',
                'status'        => 'approved',
                'created_days'  => 14,
                'messages'      => [
                    ['from'=>'student', 'days'=>14, 'h'=>9,  'content'=>"Hola Laura, tinc problemes per concentrar-me amb els jocs de temps. Em poso molt nerviosa quan el rellotge comença a córrer."],
                    ['from'=>'sop',     'days'=>13, 'h'=>10, 'content'=>"Hola Neus, entenc com et sents. És una reacció molt normal davant de situacions cronometrades. Treballarem plegades per reduir aquesta ansietat."],
                    ['from'=>'student', 'days'=>13, 'h'=>11, 'content'=>"Gràcies. Ahir vaig fer el Go/No-Go i vaig cometre molts errors per culpa dels nervis."],
                    ['from'=>'sop',     'days'=>12, 'h'=>9,  'content'=>"He revisat la teva sessió i veig que milloraves a la meitat del joc. Això és un senyal molt positiu!"],
                    ['from'=>'student', 'days'=>11, 'h'=>16, 'content'=>"No m'havia adonat d'això. Quan podem parlar-ne amb més calma?"],
                    ['from'=>'sop',     'days'=>10, 'h'=>10, 'content'=>"Tenim cita el dimecres 28 de maig. Mentrestant, prova de fer els jocs al matí, quan estàs més descansada."],
                    ['from'=>'student', 'days'=>8,  'h'=>8,  'content'=>"He provat de matí i sí, em concentro molt millor. Gràcies pel consell!"],
                    ['from'=>'sop',     'days'=>7,  'h'=>11, 'content'=>"Perfecte! Ves anotant com et sents cada dia al marcador d'humor. M'ajudarà molt per a la reunió del dia 28."],
                ],
            ],
            [
                'student'       => $s[5],
                'sop'           => $sopId,
                'requested_by'  => 'sop',
                'status'        => 'approved',
                'created_days'  => 10,
                'messages'      => [
                    ['from'=>'sop',     'days'=>10, 'h'=>9,  'content'=>"Hola Marc, he revisat els teus resultats d'aquesta setmana. Vull parlar amb tu sobre les activitats d'atenció sostenida."],
                    ['from'=>'student', 'days'=>9,  'h'=>15, 'content'=>"Hola Laura. Sí, aquell joc de la lletra X se'm fa molt difícil. Em costa mantenir-me atent tant de temps."],
                    ['from'=>'sop',     'days'=>9,  'h'=>16, 'content'=>"És completament normal. L'atenció sostenida és una de les habilitats que més es pot entrenar amb pràctica constant."],
                    ['from'=>'student', 'days'=>8,  'h'=>10, 'content'=>"Quin consell em donaries? Perquè al cap de dos minuts ja m'he despistat completament."],
                    ['from'=>'sop',     'days'=>7,  'h'=>9,  'content'=>"Prova de fer-ho en un entorn sense distraccions: telèfon apagat, habitació tranquil·la. Comença amb intervals curts i ves augmentant."],
                    ['from'=>'student', 'days'=>5,  'h'=>17, 'content'=>"Ho he provat i he millorat una mica. Menys omissions que l'última vegada!"],
                    ['from'=>'sop',     'days'=>4,  'h'=>10, 'content'=>"Excel·lent progrés Marc! Continua amb aquesta tàctica. Parlarem els resultats a la propera cita."],
                ],
            ],
            [
                'student'       => $s[8],
                'sop'           => $sopId,
                'requested_by'  => 'student',
                'status'        => 'approved',
                'created_days'  => 9,
                'messages'      => [
                    ['from'=>'student', 'days'=>9,  'h'=>8,  'content'=>"Bon dia, tinc dubtes sobre com funciona el joc de la Torre de Hanoi. No acabo d'entendre les regles."],
                    ['from'=>'sop',     'days'=>9,  'h'=>10, 'content'=>"Bon dia Júlia! L'objectiu és moure tots els discos d'una columna a l'altra sense posar mai un disc gran damunt d'un de petit."],
                    ['from'=>'student', 'days'=>8,  'h'=>9,  'content'=>"Ah entenc. I puc moure qualsevol disc en qualsevol moment?"],
                    ['from'=>'sop',     'days'=>8,  'h'=>10, 'content'=>"Sí, però només pots moure un disc a la vegada i sempre al cim d'una pila. La clau és pensar uns quants passos endavant."],
                    ['from'=>'student', 'days'=>7,  'h'=>19, 'content'=>"Ho he provat i he fet 28 moviments per 4 discos. Està bé?"],
                    ['from'=>'sop',     'days'=>6,  'h'=>9,  'content'=>"La solució òptima és 15 moviments, però 28 és un excel·lent primer intent! L'important és entendre la lògica."],
                    ['from'=>'student', 'days'=>5,  'h'=>20, 'content'=>"Gràcies! He tornat a provar i he fet 19. Estic millorant!"],
                    ['from'=>'sop',     'days'=>4,  'h'=>9,  'content'=>"Molt bé Júlia! Estàs aprenent ràpidament. Segueix practicant i parlarem dels teus avenços la setmana vinent."],
                ],
            ],
            [
                'student'       => $s[1],
                'sop'           => $sopId,
                'requested_by'  => 'sop',
                'status'        => 'approved',
                'created_days'  => 6,
                'messages'      => [
                    ['from'=>'sop',     'days'=>6, 'h'=>9,  'content'=>"Hola Àlex, he vist que has completat 3 de les 4 activitats de la col·lecció d'abril. Molt bé! Et falta el Visual Memory."],
                    ['from'=>'student', 'days'=>5, 'h'=>16, 'content'=>"Hola Laura! Sí, el trobo una mica complicat. No sé per on començar quan hi ha molts símbols a la graella."],
                    ['from'=>'sop',     'days'=>5, 'h'=>17, 'content'=>"Un truc: mira primer les cantonades i els extrems de la graella, i deixa el centre per al final. Ajuda molt a organitzar la memòria."],
                    ['from'=>'student', 'days'=>4, 'h'=>15, 'content'=>"D'acord, ho provaré avui a la tarda!"],
                    ['from'=>'sop',     'days'=>4, 'h'=>16, 'content'=>"Perfecte! I recorda que tens cita amb mi el dimarts 21. Parlarem dels resultats junts."],
                    ['from'=>'student', 'days'=>3, 'h'=>18, 'content'=>"Molt millor! He recordat 8 de 10 símbols. Gràcies pel truc, Laura!"],
                    ['from'=>'sop',     'days'=>2, 'h'=>9,  'content'=>"Genial Àlex! Veig que has completat la col·lecció sencera. Estàs fent un treball excel·lent."],
                    ['from'=>'student', 'days'=>1, 'h'=>10, 'content'=>"Gràcies! Estic content amb els meus resultats. Fins dimarts!"],
                ],
            ],
        ];

        $chatCount = 0;
        foreach ($conversations as $conv) {
            if (!$conv['student']) continue;

            $req = DB::table('enso_support_requests')
                ->where('student_id', $conv['student'])
                ->where('sop_id', $conv['sop'])
                ->first();

            if (!$req) {
                $lastMsg = end($conv['messages']);
                DB::table('enso_support_requests')->insert([
                    'student_id'   => $conv['student'],
                    'sop_id'       => $conv['sop'],
                    'requested_by' => $conv['requested_by'],
                    'status'       => $conv['status'],
                    'created_at'   => now()->subDays($conv['created_days']),
                    'updated_at'   => now()->subDays($lastMsg['days']),
                ]);
                $req = DB::table('enso_support_requests')
                    ->where('student_id', $conv['student'])
                    ->where('sop_id', $conv['sop'])
                    ->orderByDesc('id')
                    ->first();
            }

            $hasMessages = DB::table('enso_chat_messages')
                ->where('support_request_id', $req->id)
                ->exists();

            if (!$hasMessages) {
                foreach ($conv['messages'] as $msg) {
                    $senderId = $msg['from'] === 'sop' ? $conv['sop'] : $conv['student'];
                    DB::table('enso_chat_messages')->insert([
                        'support_request_id' => $req->id,
                        'sender_id'          => $senderId,
                        'content'            => $msg['content'],
                        'sent_at'            => now()->subDays($msg['days'])->setHour($msg['h'])->setMinute(rand(0, 59)),
                    ]);
                    $chatCount++;
                }
            }
        }

        // ── 3b. Estados adicionales de solicitudes de apoyo ──────────────────
        //
        // pending_family → aparece en: SOP dashboard, SOP chat lista, Familiar chatRequests
        // closed        → aparece en: SOP chat lista + historial de mensajes
        // rejected      → en BD para completitud; no visible en vistas SOP

        // ── pending_family (sin mensajes aún) ─────────────────────────────────
        $pendingCases = [
            // Pau Serra (student3) – familiar: Anna Serra (tutor3) – iniciado por alumno
            [
                'student'      => $s[3],
                'sop'          => null,
                'requested_by' => 'student',
                'created_days' => 4,
            ],
            // Clàudia Torres (student4) – familiar: Anna Serra (tutor3) – iniciado por SOP
            [
                'student'      => $s[4],
                'sop'          => $sopId,
                'requested_by' => 'sop',
                'created_days' => 2,
            ],
        ];

        foreach ($pendingCases as $pc) {
            if (!$pc['student']) continue;
            $activeExists = DB::table('enso_support_requests')
                ->where('student_id', $pc['student'])
                ->whereNotIn('status', ['rejected', 'closed'])
                ->exists();
            if (!$activeExists) {
                DB::table('enso_support_requests')->insert([
                    'student_id'   => $pc['student'],
                    'sop_id'       => $pc['sop'],
                    'requested_by' => $pc['requested_by'],
                    'status'       => 'pending_family',
                    'created_at'   => now()->subDays($pc['created_days']),
                    'updated_at'   => now()->subDays($pc['created_days']),
                ]);
            }
        }

        // ── closed (históricas con mensajes) ─────────────────────────────────
        $closedConvs = [
            [
                // Pau Serra: resolta fa 70 dies (anterior a la pending_family actual)
                'student'      => $s[3],
                'sop'          => $sopId,
                'requested_by' => 'student',
                'created_days' => 72,
                'messages'     => [
                    ['from'=>'student','days'=>72,'h'=>9,  'content'=>"Hola, tinc dificultats per entendre les instruccions d'alguns jocs. Em podeu ajudar?"],
                    ['from'=>'sop',    'days'=>71,'h'=>10, 'content'=>"Hola Pau! Clar que sí. Quin joc t'és més difícil d'entendre?"],
                    ['from'=>'student','days'=>71,'h'=>11, 'content'=>"El Reverse Sequence Memory. No entenc quan he de prémer i en quin ordre."],
                    ['from'=>'sop',    'days'=>70,'h'=>9,  'content'=>"Veus una seqüència de caselles que s'il·luminen. Has de repetir-la però en ordre invers: l'última primer. Prova-ho sense pressa."],
                    ['from'=>'student','days'=>68,'h'=>16, 'content'=>"Ho he entès ara! He completat la primera ronda correctament. Moltes gràcies!"],
                    ['from'=>'sop',    'days'=>67,'h'=>10, 'content'=>"Excel·lent Pau! Molt bona actitud. Tanquem aquí. Si tens més dubtes, torna a obrir una sol·licitud sempre que vulguis."],
                ],
            ],
            [
                // Àlex Roca: conversa resolta fa 40 dies (anterior a l'approved actual)
                'student'      => $s[1],
                'sop'          => $sopId,
                'requested_by' => 'student',
                'created_days' => 42,
                'messages'     => [
                    ['from'=>'student','days'=>42,'h'=>10, 'content'=>"Hola Laura, volia preguntar si els resultats del Go/No-Go d'ahir eren normals. Vaig fer molts errors al principi."],
                    ['from'=>'sop',    'days'=>41,'h'=>9,  'content'=>"Hola Àlex! Sí, és completament normal. El teu cervell s'estava adaptant al patró del joc. Els errors inicials esperat."],
                    ['from'=>'student','days'=>41,'h'=>15, 'content'=>"M'alegra saber-ho. I el temps de resposta? Era massa lent?"],
                    ['from'=>'sop',    'days'=>40,'h'=>9,  'content'=>"El teu temps de resposta estava dins la mitjana. El que importa és la tendència: si cada sessió millores una mica, estàs progressant."],
                    ['from'=>'student','days'=>39,'h'=>17, 'content'=>"Perfecte, moltes gràcies! Em quedo molt més tranquil ara."],
                    ['from'=>'sop',    'days'=>38,'h'=>10, 'content'=>"De res Àlex! Tanquem aquí. Estem molt contents amb la teva evolució. Fins aviat al seguiment!"],
                ],
            ],
        ];

        foreach ($closedConvs as $conv) {
            if (!$conv['student']) continue;
            // Comprova que no existeixi ja una closed per a aquest alumne+sop amb la mateixa antiguitat
            $closedExists = DB::table('enso_support_requests')
                ->where('student_id', $conv['student'])
                ->where('sop_id', $conv['sop'])
                ->where('status', 'closed')
                ->exists();
            if ($closedExists) continue;

            DB::table('enso_support_requests')->insert([
                'student_id'   => $conv['student'],
                'sop_id'       => $conv['sop'],
                'requested_by' => $conv['requested_by'],
                'status'       => 'closed',
                'created_at'   => now()->subDays($conv['created_days']),
                'updated_at'   => now()->subDays($conv['messages'][array_key_last($conv['messages'])]['days']),
            ]);

            $req = DB::table('enso_support_requests')
                ->where('student_id', $conv['student'])
                ->where('status', 'closed')
                ->orderByDesc('id')
                ->first();

            foreach ($conv['messages'] as $msg) {
                $senderId = $msg['from'] === 'sop' ? $conv['sop'] : $conv['student'];
                DB::table('enso_chat_messages')->insert([
                    'support_request_id' => $req->id,
                    'sender_id'          => $senderId,
                    'content'            => $msg['content'],
                    'sent_at'            => now()->subDays($msg['days'])->setHour($msg['h'])->setMinute(rand(0, 59)),
                ]);
                $chatCount++;
            }
        }

        // ── rejected (histórico para Clàudia, anterior a la pending_family actual) ──
        if ($s[4]) {
            $rejectedExists = DB::table('enso_support_requests')
                ->where('student_id', $s[4])
                ->where('status', 'rejected')
                ->exists();
            if (!$rejectedExists) {
                DB::table('enso_support_requests')->insert([
                    'student_id'   => $s[4],
                    'sop_id'       => null,
                    'requested_by' => 'student',
                    'status'       => 'rejected',
                    'created_at'   => now()->subDays(45),
                    'updated_at'   => now()->subDays(44),
                ]);
            }
        }

        // ── Cita pending_family para el Familiar Dashboard (sessionRequests) ──────
        // Familiar3 (Anna Serra) gestiona a Pau + Clàudia → verá este pending en su panel
        DB::table('enso_appointments')->updateOrInsert(
            ['title' => 'Valoració inicial Pau Serra'],
            [
                'observations' => "Primera valoració psicológica sol·licitada per orientació. Revisió del perfil cognitiu inicial.",
                'start_time'   => '2026-06-05 10:00:00',
                'end_time'     => '2026-06-05 10:30:00',
                'location'     => 'onsite',
                'student_id'   => $s[3],
                'sop_id'       => $sopId,
                'status'       => 'pending_family',
                'created_at'   => now(),
                'updated_at'   => now(),
            ]
        );
        $apptPau = DB::table('enso_appointments')->where('title', 'Valoració inicial Pau Serra')->first();
        if ($apptPau) {
            foreach (array_filter([$s[3], $sopId]) as $userId) {
                DB::table('enso_appt_user')->updateOrInsert(['appt_id' => $apptPau->id, 'user_id' => $userId]);
            }
        }

        // ── Cita rejected (para tener el estado en appointments también) ──────
        DB::table('enso_appointments')->updateOrInsert(
            ['title' => 'Sessió de seguiment Clàudia Torres'],
            [
                'observations' => "Sessió de seguiment proposada per orientació. Pendent de confirmació familiar.",
                'start_time'   => '2026-05-15 11:00:00',
                'end_time'     => '2026-05-15 11:30:00',
                'location'     => 'online',
                'student_id'   => $s[4],
                'sop_id'       => $sopId,
                'status'       => 'rejected',
                'created_at'   => now()->subDays(10),
                'updated_at'   => now()->subDays(9),
            ]
        );

        // ── 4. SOP Tracking adicional ─────────────────────────────────────────
        $tracking = [
            ['student@enso.local',  '2025-11-15', "Seguiment trimestral. L'alumne ha millorat notablement la concentració en les activitats d'atenció. Es mantenen les dificultats en memòria de treball però amb progressió positiva."],
            ['student@enso.local',  '2026-01-20', "Revisió de resultats del primer trimestre. Àlex mostra una evolució molt positiva en les activitats de Go/No-Go (85% precisió). La família informa de millora en el rendiment acadèmic general."],
            ['student@enso.local',  '2026-03-10', "Avaluació de mig curs. Control inhibitori consolidat. S'incorpora la col·lecció de memòria i planificació per treballar les funcions executives."],
            ['student@enso.local',  '2026-04-28', "Pre-seguiment final de curs. L'alumne ha completat totes les col·leccions assignades. Es recomana manteniment amb activitats de memòria de treball per al proper curs."],
            ['student2@enso.local', '2026-01-15', "Sessió de seguiment. L'alumna continua mostrant ansietat davant les activitats cronometrades. S'inicia tècnica de respiració guiada abans de cada sessió de joc."],
            ['student2@enso.local', '2026-03-05', "Millora notable en la gestió de l'ansietat. Ha completat la col·lecció d'abril parcialmente. S'assigna col·lecció individual per intensificar el treball d'atenció."],
            ['student5@enso.local', '2026-02-10', "Derivació des de tutoria. Marc presenta dificultats de concentració que afecten el rendiment acadèmic. S'incorpora al grup Seguiment SOP."],
            ['student5@enso.local', '2026-04-15', "Revisió bimestral. Millora del 15% en precisió en atenció sostenida respecte al mes anterior. Continuar amb el pla actual."],
            ['student8@enso.local', '2026-01-20', "Primera avaluació individual. Júlia presenta bon perfil de memòria de treball però dèficit en funcions executives (planificació i flexibilitat cognitiva)."],
            ['student8@enso.local', '2026-03-20', "Seguiment als 2 mesos. Ha millorat en planificació (Torre de Hanoi: de 35 a 22 moviments de mitjana). S'intensifiquen les activitats de Trail Making."],
            ['student8@enso.local', '2026-05-05', "Seguiment trimestral. Excel·lent evolució en tots els àmbits. Es proposa tancar el seguiment intensiu al final de curs i passar a seguiment mensual."],
        ];

        foreach ($tracking as [$email, $date, $notes]) {
            $studentId = $uid($email);
            if (!$studentId) continue;
            DB::table('enso_sop_tracking')->updateOrInsert(
                ['student_id' => $studentId, 'tracking_date' => $date],
                ['notes' => $notes, 'author_id' => $sopId, 'created_at' => now(), 'updated_at' => now()]
            );
        }

        // ── 5. Citas adicionales ──────────────────────────────────────────────
        $appointments = [
            [
                'title'       => 'Seguiment Neus Vidal',
                'observations'=> "Revisió dels resultats de la col·lecció individual i evolució de l'ansietat.",
                'start_time'  => '2026-05-22 10:30:00',
                'end_time'    => '2026-05-22 11:00:00',
                'location'    => 'online',
                'student_id'  => $s[2],
                'sop_id'      => $sopId,
                'status'      => 'approved',
            ],
            [
                'title'       => 'Reunió família Roca',
                'observations'=> "Reunió trimestral amb Rosa Roca per revisar l'evolució d'Àlex i comentar els resultats.",
                'start_time'  => '2026-05-27 16:00:00',
                'end_time'    => '2026-05-27 16:30:00',
                'location'    => 'onsite',
                'student_id'  => $s[1],
                'sop_id'      => $sopId,
                'status'      => 'approved',
            ],
            [
                'title'       => 'Revisió resultats Àlex Roca',
                'observations'=> "Sessió de revisió dels resultats de fi de curs i planificació per al proper curs.",
                'start_time'  => '2026-06-10 09:00:00',
                'end_time'    => '2026-06-10 09:30:00',
                'location'    => 'online',
                'student_id'  => $s[1],
                'sop_id'      => $sopId,
                'status'      => 'approved',
            ],
            [
                'title'       => 'Entrevista inicial Oriol Bosch',
                'observations'=> "Primera entrevista de valoració. Derivació des de tutoria per dificultats de relació social.",
                'start_time'  => '2026-06-17 11:00:00',
                'end_time'    => '2026-06-17 11:30:00',
                'location'    => 'onsite',
                'student_id'  => $s[7],
                'sop_id'      => $sopId,
                'status'      => 'pending_family',
            ],
            [
                'title'       => 'Tancament seguiment Marc López',
                'observations'=> "Sessió de tancament del seguiment intensiu de Marc. Revisió global de resultats del curs.",
                'start_time'  => '2026-06-24 10:00:00',
                'end_time'    => '2026-06-24 10:30:00',
                'location'    => 'online',
                'student_id'  => $s[5],
                'sop_id'      => $sopId,
                'status'      => 'approved',
            ],
        ];

        foreach ($appointments as $appt) {
            DB::table('enso_appointments')->updateOrInsert(
                ['title' => $appt['title']],
                [...$appt, 'created_at' => now(), 'updated_at' => now()]
            );

            $apptRow = DB::table('enso_appointments')->where('title', $appt['title'])->first();

            foreach (array_filter([$appt['student_id'], $appt['sop_id']]) as $userId) {
                DB::table('enso_appt_user')->updateOrInsert(['appt_id' => $apptRow->id, 'user_id' => $userId]);
            }

            if ($appt['student_id']) {
                $familyId = DB::table('enso_family_student')
                    ->where('student_id', $appt['student_id'])
                    ->value('family_id');
                if ($familyId) {
                    DB::table('enso_appt_user')->updateOrInsert(['appt_id' => $apptRow->id, 'user_id' => $familyId]);
                }
            }
        }

        // ── 6. Admin Requests ─────────────────────────────────────────────────
        $adminRequests = [
            // ── pending ────────────────────────────────────────────────────────
            [
                'sender'     => 'teacher@enso.local',
                'type'       => 'create_user',
                'subject'    => 'Alta alumno nuevo: Pau Fernández Soler',
                'body'       => "Bon dia. Necessito donar d'alta un nou alumne al sistema.\n\nNom: Pau Fernández Soler\nCorreu: pau.fernandez@alumnat.cat\nGrup: 1r ESO A\nFamiliar legal: Rosa Fernández (rosa.fernandez@gmail.com)\n\nGràcies.",
                'status'     => 'pending',
                'created_at' => now()->subDays(2),
            ],
            [
                'sender'     => 'sop@enso.local',
                'type'       => 'modify_role',
                'subject'    => 'Canvi de rol per a Joan Martínez',
                'body'       => "Sol·licito canviar el rol del professor Joan Martínez (teacher@enso.local) per afegir-li accés com a tutor de grup. Necessita poder veure els dashboards de tutoria dels seus alumnes de 1r ESO A per fer un seguiment més complet.",
                'status'     => 'pending',
                'created_at' => now()->subDays(3),
            ],
            [
                'sender'     => 'teacher2@enso.local',
                'type'       => 'suggestion',
                'subject'    => 'Proposta: exportació d\'informes en PDF',
                'body'       => "Seria molt útil poder exportar els informes individuals d'alumnes en format PDF per compartir-los amb les famílies a les reunions trimestrals. Actualment hem d'agafar captures de pantalla, cosa que és poc professional.\n\nConsideraria incloure: resum de nivell de risc, historial de sessions i gràfic d'evolució.",
                'status'     => 'pending',
                'created_at' => now()->subDays(1),
            ],
            [
                'sender'     => 'tutor@enso.local',
                'type'       => 'other',
                'subject'    => 'Error d\'accés al calendari de cites',
                'body'       => "Hola, des d'ahir no puc accedir per veure les cites programades del meu fill Àlex Roca. Quan faig clic a 'Cites' m'apareix una pàgina en blanc sense cap error visible. Podeu revisar-ho? Gràcies.",
                'status'     => 'pending',
                'created_at' => now()->subHours(5),
            ],

            // ── resolved ───────────────────────────────────────────────────────
            [
                'sender'     => 'sop2@enso.local',
                'type'       => 'create_user',
                'subject'    => 'Alta professora substituta: Marta Puig',
                'body'       => "Cal donar d'alta a Marta Puig com a professora substituta per al grup 2n ESO B durant el mes de juny. Les seves dades:\n\nNom: Marta Puig Bosch\nCorreu: marta.puig@centre.cat\nGrup: 2n ESO B (substitució temporal)",
                'status'     => 'resolved',
                'created_at' => now()->subDays(21),
            ],
            [
                'sender'     => 'teacher@enso.local',
                'type'       => 'modify_role',
                'subject'    => 'Accés de tutoria per a Carla Puig',
                'body'       => "La professora Carla Puig (teacher2@enso.local) necessita accés al dashboard de tutoria per poder fer seguiment dels alumnes de 2n ESO B. Actualment només té accés de professora i no veu els indicadors de benestar.",
                'status'     => 'resolved',
                'created_at' => now()->subDays(14),
            ],
            [
                'sender'     => 'sop@enso.local',
                'type'       => 'suggestion',
                'subject'    => 'Millora visual del nivell de risc cognitiu',
                'body'       => "Suggereixo afegir un codi de colors al llistat d'alumnes per identificar ràpidament el nivell de risc cognitiu:\n\n🔴 Alt → vermell\n🟡 Mitjà → groc\n🟢 Baix → verd\n⚪ Sense dades → gris\n\nFacilitaria molt el dia a dia al panell SOP i de tutoria.",
                'status'     => 'resolved',
                'created_at' => now()->subDays(7),
            ],

            // ── dismissed ──────────────────────────────────────────────────────
            [
                'sender'     => 'tutor2@enso.local',
                'type'       => 'other',
                'subject'    => 'Canvi de contrasenya urgent',
                'body'       => "He oblidat la meva contrasenya i no puc entrar al sistema. Necessito accés urgent per veure les cites del meu fill. Com la puc recuperar?",
                'status'     => 'dismissed',
                'created_at' => now()->subDays(28),
            ],
            [
                'sender'     => 'teacher3@enso.local',
                'type'       => 'suggestion',
                'subject'    => 'Integrar Kahoot amb el sistema ENSO',
                'body'       => "Seria interessant integrar Kahoot per complementar les activitats cognitives amb dinàmiques de grup a l'aula. Podria funcionar com a activitat introductòria abans de les sessions individuals.",
                'status'     => 'dismissed',
                'created_at' => now()->subDays(15),
            ],
        ];

        foreach ($adminRequests as $req) {
            $senderId = $uid($req['sender']);
            if (!$senderId) continue;
            DB::table('enso_admin_requests')->updateOrInsert(
                ['sender_id' => $senderId, 'subject' => $req['subject']],
                [
                    'type'       => $req['type'],
                    'body'       => $req['body'],
                    'status'     => $req['status'],
                    'created_at' => $req['created_at'],
                    'updated_at' => $req['created_at'],
                ]
            );
        }

        // ── 7. Derivaciones SOP adicionales (enso_sop_referrals) ─────────────
        $teacherId  = $uid('teacher@enso.local');
        $teacher3Id = $uid('teacher3@enso.local');
        $sop2Id     = $uid('sop2@enso.local');

        $richReferrals = [
            [
                'teacher_id' => $teacherId,
                'student_id' => $s[1],
                'type'       => 'chat',
                'urgency'    => 'normal',
                'reason'     => 'Àlex ha mostrat signes d\'aïllament social a l\'aula durant les últimes dues setmanes. Es recomana iniciar contacte des d\'orientació.',
                'status'     => 'resolved',
                'days_ago'   => 30,
            ],
            [
                'teacher_id' => $teacher3Id,
                'student_id' => $s[6],
                'type'       => 'general',
                'urgency'    => 'normal',
                'reason'     => 'Oriol presenta dificultats per mantenir l\'atenció durant les classes. Els resultats de jocs també mostren una baixada en les puntuacions d\'atenció sostenida.',
                'status'     => 'pending',
                'days_ago'   => 3,
            ],
            [
                'teacher_id' => $teacherId,
                'student_id' => $s[8],
                'type'       => 'appointment',
                'urgency'    => 'high',
                'reason'     => 'Júlia ha tingut diverses crisis d\'ansietat a classe. La família ha estat notificada. Es sol·licita cita urgent amb orientació per coordinar una resposta conjunta.',
                'status'     => 'pending',
                'days_ago'   => 1,
            ],
            [
                'teacher_id' => $sop2Id,
                'student_id' => $s[9],
                'type'       => 'general',
                'urgency'    => 'normal',
                'reason'     => 'Arnau té dificultats d\'integració al grup nou. Ha canviat de centre aquest curs i la transició és complicada. Es recomana seguiment.',
                'status'     => 'dismissed',
                'days_ago'   => 20,
            ],
        ];

        $referralCount = 0;
        foreach ($richReferrals as $ref) {
            if (!$ref['teacher_id'] || !$ref['student_id']) continue;
            $exists = DB::table('enso_sop_referrals')
                ->where('teacher_id', $ref['teacher_id'])
                ->where('student_id', $ref['student_id'])
                ->exists();
            if (!$exists) {
                DB::table('enso_sop_referrals')->insert([
                    'teacher_id' => $ref['teacher_id'],
                    'student_id' => $ref['student_id'],
                    'type'       => $ref['type'],
                    'urgency'    => $ref['urgency'],
                    'reason'     => $ref['reason'],
                    'status'     => $ref['status'],
                    'created_at' => now()->subDays($ref['days_ago']),
                    'updated_at' => now()->subDays($ref['days_ago']),
                ]);
                $referralCount++;
            }
        }

        $this->command->info('✔ EnsoRichDataSeeder completado:');
        $this->command->info("  · 3 colecciones nuevas con 3-5 juegos cada una");
        $this->command->info("  · {$sessionCount} sesiones de juego para 8 estudiantes");
        $this->command->info("  · {$chatCount} mensajes de chat en 4+2 conversaciones");
        $this->command->info("  · 11 entradas adicionales de SOP Tracking (con author_id)");
        $this->command->info("  · 7 citas (approved + pending_family + rejected)");
        $this->command->info("  · Solicitudes en todos los estados: approved, pending_family, closed, rejected");
        $this->command->info("  · {$referralCount} derivaciones SOP (enso_sop_referrals)");
    }

    // ── Generadores de datos de sesión ────────────────────────────────────────

    private function generateData(string $type, string $q): array
    {
        return match ($type) {
            'knownWords'      => $this->knownWordsData($q),
            'goNoGo'          => $this->goNoGoData($q),
            'visualMemory'    => $this->visualMemoryData($q),
            'sostenida'       => $this->sostenidaData($q),
            'reverseSequence' => $this->reverseSequenceData($q),
            'torreHanoi'      => $this->torreHanoiData($q),
            'trailMaking'     => $this->trailMakingData($q),
            'stopSignal'      => $this->stopSignalData($q),
            'wordsBox'        => $this->wordsBoxData($q),
            'lexicalDecision' => $this->lexicalDecisionData($q),
            'fonologica'      => $this->fonologicaData($q),
            default           => [],
        };
    }

    private function acc(string $q, int $good, int $medium, int $poor): int
    {
        return match ($q) {
            'good'  => $good,
            'medium'=> $medium,
            default => $poor,
        };
    }

    private function knownWordsData(string $q): array
    {
        $words   = ['Casa','Perro','Gato','Árbol','Silla','Flurp','Zanto','Tribo','Mesa','Libro'];
        $correct = $this->acc($q, 9, 7, 4);
        $avgRt   = $this->acc($q, rand(900,1200), rand(1200,1600), rand(1600,2200));
        $rounds  = [];
        for ($i = 0; $i < 10; $i++) {
            $rounds[] = ['word' => $words[$i], 'correct' => $i < $correct, 'round' => $i + 1];
        }
        shuffle($rounds);
        return [
            'numErrors' => 10 - $correct,
            'duration'  => $avgRt * 10,
            'gameType'  => 'knownwords',
            'summary'   => [
                'totalAnswers'        => 10,
                'correctAnswers'      => $correct,
                'accuracy'            => $correct * 10,
                'averageResponseTime' => $avgRt,
            ],
            'detailedResults' => $rounds,
        ];
    }

    private function goNoGoData(string $q): array
    {
        $total   = 20;
        $correct = $this->acc($q, 18, 14, 10);
        $trials  = [];
        for ($i = 0; $i < $total; $i++) {
            $type     = ($i % 4 === 3) ? 'NOGO' : 'GO';
            $ok       = $i < $correct;
            $trials[] = [
                'stimulusType' => $type,
                'correct'      => $ok,
                'responseTime' => ($type === 'GO' && $ok) ? rand(280, 700) : null,
                'errorType'    => !$ok ? ($type === 'GO' ? 'omission' : 'commission') : null,
            ];
        }
        $rts         = array_filter(array_column($trials, 'responseTime'));
        $commissions = \count(array_filter($trials, fn($r) => $r['errorType'] === 'commission'));
        $omissions   = \count(array_filter($trials, fn($r) => $r['errorType'] === 'omission'));
        $rtsCount    = \count($rts);
        return [
            'numErrors' => $commissions + $omissions,
            'duration'  => 90000,
            'gameType'  => 'gonogo',
            'summary'   => [
                'totalTrials'         => $total,
                'correctAnswers'      => $correct,
                'accuracy'            => round($correct / $total * 100),
                'commissionErrors'    => $commissions,
                'omissionErrors'      => $omissions,
                'averageResponseTime' => $rtsCount ? round(array_sum($rts) / $rtsCount) : 0,
                'fastestResponse'     => $rtsCount ? min($rts) : 0,
                'slowestResponse'     => $rtsCount ? max($rts) : 0,
                'impulsivityIndex'    => $commissions > $omissions ? 'high' : 'normal',
            ],
            'detailedResults' => $trials,
        ];
    }

    private function visualMemoryData(string $q): array
    {
        $correct = $this->acc($q, 9, 7, 4);
        $avgRt   = $this->acc($q, rand(1500,2000), rand(2000,2800), rand(2800,4000));
        $rounds  = [];
        for ($i = 0; $i < 10; $i++) {
            $rounds[] = [
                'round'        => $i + 1,
                'correct'      => $i < $correct,
                'errors'       => $i < $correct ? 0 : rand(1, 3),
                'responseTime' => rand(1500, 4000),
            ];
        }
        return [
            'numErrors' => 10 - $correct,
            'duration'  => $avgRt * 10,
            'gameType'  => 'visualmemory',
            'summary'   => [
                'totalRounds'         => 10,
                'correctRounds'       => $correct,
                'accuracy'            => $correct * 10,
                'averageResponseTime' => $avgRt,
            ],
            'detailedResults' => $rounds,
        ];
    }

    private function sostenidaData(string $q): array
    {
        $total       = 60;
        $correct     = $this->acc($q, 55, 44, 30);
        $omissions   = max(0, $total - $correct - rand(0, 5));
        $falseAlarms = max(0, $total - $correct - $omissions);
        return [
            'numErrors' => $omissions + $falseAlarms,
            'duration'  => 180000,
            'gameType'  => 'sustainedattention',
            'summary'   => [
                'totalStimuli'        => $total,
                'correctAnswers'      => $correct,
                'omissions'           => $omissions,
                'falseAlarms'         => $falseAlarms,
                'accuracy'            => round($correct / $total * 100),
                'averageResponseTime' => $this->acc($q, rand(350,500), rand(500,700), rand(700,1000)),
            ],
            'detailedResults' => [],
        ];
    }

    private function reverseSequenceData(string $q): array
    {
        $correct = $this->acc($q, 8, 6, 3);
        $maxLen  = $this->acc($q, 7, 5, 3);
        $rounds  = [];
        for ($i = 0; $i < 10; $i++) {
            $len      = min(max(2, \intval($i / 2) + 2), $maxLen + 1);
            $rounds[] = [
                'round'    => $i + 1,
                'length'   => $len,
                'correct'  => $i < $correct,
                'sequence' => array_fill(0, $len, rand(0, 8)),
            ];
        }
        return [
            'numErrors' => 10 - $correct,
            'duration'  => 90000,
            'gameType'  => 'reversesequence',
            'summary'   => [
                'totalRounds'   => 10,
                'correctRounds' => $correct,
                'maxLength'     => $maxLen,
                'accuracy'      => $correct * 10,
            ],
            'detailedResults' => $rounds,
        ];
    }

    private function torreHanoiData(string $q): array
    {
        $optimal    = 15;
        $totalMoves = $this->acc($q, rand(16,20), rand(22,32), rand(35,55));
        $durationS  = $this->acc($q, rand(90,140), rand(141,220), rand(221,360));
        return [
            'numErrors' => $totalMoves - $optimal,
            'duration'  => $durationS * 1000,
            'gameType'  => 'towerofhanoi',
            'summary'   => [
                'totalMoves'   => $totalMoves,
                'optimalMoves' => $optimal,
                'extraMoves'   => $totalMoves - $optimal,
                'retries'      => $this->acc($q, 0, rand(1,2), rand(2,4)),
                'duration'     => $durationS,
                'efficiency'   => round($optimal / $totalMoves * 100),
            ],
            'detailedResults' => [],
        ];
    }

    private function trailMakingData(string $q): array
    {
        $tA = $this->acc($q, rand(25,40),  rand(41,70),  rand(71,120));
        $tB = $this->acc($q, rand(50,80),  rand(81,140), rand(141,240));
        $eA = $this->acc($q, 0,            rand(1,2),    rand(2,4));
        $eB = $this->acc($q, rand(0,1),    rand(1,3),    rand(3,6));
        return [
            'numErrors' => $eA + $eB,
            'duration'  => ($tA + $tB) * 1000,
            'gameType'  => 'trailmaking',
            'summary'   => [
                'partA'       => ['time' => $tA, 'errors' => $eA],
                'partB'       => ['time' => $tB, 'errors' => $eB],
                'switchCost'  => $tB - $tA,
                'totalErrors' => $eA + $eB,
            ],
            'detailedResults' => [],
        ];
    }

    private function stopSignalData(string $q): array
    {
        $total      = 40;
        $correct    = $this->acc($q, 36, 28, 18);
        $inhibFails = $this->acc($q, rand(1,3), rand(4,7), rand(8,14));
        $omissions  = max(0, $total - $correct - $inhibFails);
        return [
            'numErrors' => $inhibFails + $omissions,
            'duration'  => 120000,
            'gameType'  => 'stopsignal',
            'summary'   => [
                'totalTrials'         => $total,
                'correctAnswers'      => $correct,
                'inhibitionFailures'  => $inhibFails,
                'omissions'           => $omissions,
                'accuracy'            => round($correct / $total * 100),
                'averageResponseTime' => $this->acc($q, rand(300,450), rand(450,600), rand(600,850)),
            ],
            'detailedResults' => [],
        ];
    }

    private function wordsBoxData(string $q): array
    {
        $categories = ['animals','fruites','colors','mobles','roba','vehicles','esports','eines','aliments','llocs'];
        $correct    = $this->acc($q, 9, 7, 4);
        $avgRt      = $this->acc($q, rand(14000,18000), rand(18000,22000), rand(22000,29000));
        $rounds     = [];
        for ($i = 0; $i < 10; $i++) {
            $rounds[] = [
                'round'        => $i + 1,
                'category'     => $categories[$i],
                'correct'      => $i < $correct,
                'responseTime' => rand(12000, 28000),
            ];
        }
        return [
            'numErrors' => 10 - $correct,
            'duration'  => $avgRt * 10,
            'gameType'  => 'wordsbox',
            'summary'   => [
                'totalRounds'         => 10,
                'correctRounds'       => $correct,
                'accuracy'            => $correct * 10,
                'averageResponseTime' => $avgRt,
            ],
            'detailedResults' => $rounds,
        ];
    }

    private function lexicalDecisionData(string $q): array
    {
        $total   = 20;
        $correct = $this->acc($q, 18, 14, 9);
        $avgRt   = $this->acc($q, rand(600,900), rand(900,1300), rand(1300,1900));
        return [
            'numErrors' => $total - $correct,
            'duration'  => $avgRt * $total,
            'gameType'  => 'lexicaldecision',
            'summary'   => [
                'totalStimuli'        => $total,
                'correctAnswers'      => $correct,
                'accuracy'            => round($correct / $total * 100),
                'averageResponseTime' => $avgRt,
                'highFreqAccuracy'    => $this->acc($q, 95, 80, 55),
                'lowFreqAccuracy'     => $this->acc($q, 85, 65, 40),
            ],
            'detailedResults' => [],
        ];
    }

    private function fonologicaData(string $q): array
    {
        $total   = 12;
        $correct = $this->acc($q, 11, 8, 5);
        $avgRt   = $this->acc($q, rand(4000,7000), rand(7000,12000), rand(12000,18000));
        return [
            'numErrors' => $total - $correct,
            'duration'  => $avgRt * $total,
            'gameType'  => 'phonologicawareness',
            'summary'   => [
                'totalRounds'         => $total,
                'correctAnswers'      => $correct,
                'accuracy'            => round($correct / $total * 100),
                'averageResponseTime' => $avgRt,
            ],
            'detailedResults' => [],
        ];
    }
}
