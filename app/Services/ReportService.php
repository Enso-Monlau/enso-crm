<?php

namespace App\Services;

use App\Models\EnsoInsight;
use App\Models\EnsoReport;
use App\Models\EnsoUser;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Storage;
use OpenAI\Laravel\Facades\OpenAI;

class ReportService
{
    public function generate(
        int $studentId,
        int $generatedBy,
        string $mode = 'snapshot',
        string $audience = 'sop'
    ): EnsoReport {

        $student = EnsoUser::findOrFail($studentId);

        $insightsQuery = EnsoInsight::where('student_id', $studentId)
            ->where('type', 'global')
            ->orderByDesc('created_at');

        $insights = match ($mode) {
            'comparative' => $insightsQuery->limit(2)->get(),
            default       => $insightsQuery->limit(1)->get(),
        };

        if ($insights->isEmpty()) {
            throw new \RuntimeException(
                'No hay insights globales disponibles. ' .
                'Ejecuta primero el análisis con Ensō·Insight.'
            );
        }

        $insightTexts = $insights->map(fn($i) =>
            "Análisis del " . $i->created_at->format('d/m/Y') . ":\n" . $i->content
        )->implode("\n\n---\n\n");

        $audienceInstructions = match ($audience) {
            'sop' =>
                'El destinatario es el equipo de orientación psicopedagógica (SOP): psicólogos y orientadores. ' .
                'Puedes y debes usar terminología técnica psicopedagógica apropiada: control inhibitorio, ' .
                'memoria de trabajo, velocidad de procesamiento, flexibilidad cognitiva, span visuoespacial, ' .
                'conciencia fonológica, etc. ' .
                'NUNCA uses etiquetas diagnósticas (TDAH, dislexia, TEA) ni afirmaciones clínicas definitivas. ' .
                'Usa lenguaje de indicadores y observación: "los datos indican", "el patrón sugiere", ' .
                '"se observa una tendencia a". ' .
                'Tono técnico, conciso y orientado a la toma de decisiones del equipo. ' .
                'Sin introducción genérica ni repetición de información.',

            'teacher' =>
                'El destinatario es el tutor o tutora del alumno. ' .
                'Usa lenguaje educativo accesible, sin jerga psicológica. ' .
                'Céntrate en qué puede observar en el aula y cómo acompañar al alumno en el día a día. ' .
                'Sin tecnicismos. Tono constructivo y práctico.',

            'family' =>
                'El destinatario es la familia del alumno. ' .
                'Lenguaje muy sencillo, cálido y cercano. Sin ningún término técnico ni educativo especializado. ' .
                'Destaca fortalezas primero, luego áreas de mejora en positivo. ' .
                'Tono esperanzador y de acompañamiento.',

            default => '',
        };

        $modeLabel = match ($mode) {
            'comparative' => 'comparando los dos últimos análisis globales del alumno',
            default       => 'basado en el análisis cognitivo más reciente',
        };

        $systemPrompt =
            'Eres Ensō·Report, el asistente de redacción pedagógica del sistema Ensō. ' .
            'Generas informes a partir de análisis cognitivos procesados por Ensō·Insight. ' .
            'Adaptas el nivel técnico según el destinatario indicado en cada informe. ' .
            'Nunca emites diagnósticos clínicos ni etiquetas. ' .
            'Responde siempre en español. ' .
            'No incluyas firma, nombre ni cargo al final del informe.';

        $prompt = <<<PROMPT
        {$audienceInstructions}

        Alumno: {$student->name}
        Informe {$modeLabel}:

        {$insightTexts}

        Redacta el informe ahora. No incluyas firma, nombre ni cargo al final.
        PROMPT;

        $response = OpenAI::chat()->create([
            'model'    => 'gpt-4o-mini',
            'messages' => [
                ['role' => 'system', 'content' => $systemPrompt],
                ['role' => 'user',   'content' => $prompt],
            ],
            'max_tokens'  => 700,
            'temperature' => 0.6,
        ]);

        $reportContent = $response->choices[0]->message->content;

        $pdf = Pdf::loadView('reports.student', [
            'student'     => $student,
            'content'     => $reportContent,
            'mode'        => $mode,
            'audience'    => $audience,
            'generatedAt' => now()->format('d/m/Y H:i'),
        ]);

        $filename = 'reports/' . $studentId . '_' . now()->format('Ymd_His') . '.pdf';
        Storage::disk('local')->put($filename, $pdf->output());

        return EnsoReport::create([
            'student_id'   => $studentId,
            'generated_by' => $generatedBy,
            'mode'         => $mode,
            'audience'     => $audience,
            'content'      => $reportContent,
            'pdf_path'     => $filename,
        ]);
    }
}
