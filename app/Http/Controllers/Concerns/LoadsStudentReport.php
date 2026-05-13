<?php

namespace App\Http\Controllers\Concerns;

use App\Models\EnsoFile;
use App\Models\EnsoGameSession;
use App\Models\EnsoSopTracking;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Storage;

trait LoadsStudentReport
{
    protected function reportStudentData(string $studentId): array
    {
        $student = EnsoUser::findOrFail($studentId);

        return [
            'id'    => (string) $student->id,
            'name'  => $student->fullName(),
            'email' => $student->email ?? '',
            'group' => $student->primaryGroup()?->name ?? '—',
        ];
    }

    protected function reportTrackings(string $studentId): array
    {
        return EnsoSopTracking::where('student_id', $studentId)
            ->whereNull('deleted_at')
            ->orderByDesc('tracking_date')
            ->get()
            ->map(fn($t) => [
                'id'    => (string) $t->id,
                'date'  => $t->tracking_date?->toDateString() ?? '',
                'notes' => $t->notes ?? '',
                'files' => EnsoFile::where('table_name', 'enso_sop_tracking')
                    ->where('fk_id', $t->id)
                    ->whereNull('deleted_at')
                    ->get()
                    ->map(fn($f) => [
                        'id'   => (string) $f->id,
                        'name' => $f->name,
                        'type' => $f->type,
                        'url'  => Storage::url($f->path),
                    ])->toArray(),
            ])
            ->toArray();
    }

    protected function reportGameSessions(string $studentId): array
    {
        return EnsoGameSession::with(['collectionGame.game', 'collectionGame.collection'])
            ->where('student_id', $studentId)
            ->orderByDesc('played_at')
            ->get()
            ->map(fn($s) => [
                'id'         => (string) $s->id,
                'game'       => $s->collectionGame?->game?->name ?? '—',
                'collection' => $s->collectionGame?->collection?->name ?? '—',
                'time'       => (int) ($s->data['duration'] ?? 0),
                'errors'     => (int) ($s->data['numErrors'] ?? 0),
                'date'       => $s->played_at?->format('d/m/Y H:i') ?? '—',
                'is_valid'   => (bool) $s->is_valid,
            ])
            ->toArray();
    }
}
