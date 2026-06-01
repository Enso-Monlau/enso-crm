<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoReport;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ReportController extends Controller
{
    public function generate(Request $request, int $studentId): \Illuminate\Http\JsonResponse
    {
        $validated = $request->validate([
            'mode'     => ['required', 'in:snapshot,comparative'],
            'audience' => ['required', 'in:sop,teacher,family'],
            'type'     => ['sometimes', 'in:standard,advanced'],
        ]);

        try {
            $report = app(ReportService::class)->generate(
                studentId:   $studentId,
                generatedBy: auth()->id(),
                mode:        $validated['mode'],
                audience:    $validated['audience'],
                type:        $validated['type'] ?? 'standard',
            );

            return response()->json([
                'id'      => $report->id,
                'message' => 'Informe generado correctamente.',
            ]);

        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (\Throwable $e) {
            report($e);
            return response()->json(['message' => 'Error al generar el informe.'], 500);
        }
    }

    public function download(int $studentId, int $reportId): \Symfony\Component\HttpFoundation\StreamedResponse|\Illuminate\Http\JsonResponse
    {
        $report = EnsoReport::where('student_id', $studentId)
            ->findOrFail($reportId);

        if (!$report->pdf_path || !Storage::disk('private')->exists($report->pdf_path)) {
            return response()->json(['message' => 'PDF no disponible.'], 404);
        }

        return Storage::disk('private')->download(
            $report->pdf_path,
            'informe_' . $report->student_id . '_' . $report->created_at->format('Ymd') . '.pdf'
        );
    }

    public function index(int $studentId): \Illuminate\Http\JsonResponse
    {
        $reports = EnsoReport::where('student_id', $studentId)
            ->orderByDesc('created_at')
            ->get(['id', 'mode', 'audience', 'created_at'])
            ->map(fn($r) => [
                'id'       => $r->id,
                'mode'     => $r->mode,
                'audience' => $r->audience,
                'date'     => $r->created_at->format('d/m/Y H:i'),
            ]);

        return response()->json($reports);
    }
}
