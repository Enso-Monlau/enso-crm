<?php

namespace App\Http\Controllers\Concerns;

use App\Models\EnsoFile;
use App\Models\EnsoGameSession;
use App\Models\EnsoInsight;
use App\Models\EnsoSopTracking;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

trait LoadsStudentReport
{
    protected function reportAcademicTeachers(string $studentId): array
    {
        $teachers = DB::table('enso_users_groups as ug')
            ->join('enso_group_teachers as gt', 'ug.group_id', '=', 'gt.group_id')
            ->join('enso_users as u', 'gt.teacher_id', '=', 'u.id')
            ->join('enso_groups as g', 'ug.group_id', '=', 'g.id')
            ->where('ug.user_id', $studentId)
            ->select('u.id', 'u.name', 'u.last_name_1', 'u.email', 'g.name as group_name')
            ->distinct()
            ->orderBy('u.name')
            ->get()
            ->map(fn($r) => [
                'id'    => (string) $r->id,
                'name'  => trim("{$r->name} {$r->last_name_1}"),
                'email' => $r->email ?? '',
                'role'  => 'teacher',
                'group' => $r->group_name,
            ])
            ->toArray();

        $sop = DB::table('enso_roles_assignations as ra')
            ->join('enso_roles as r', 'ra.role_id', '=', 'r.id')
            ->join('enso_users as u', 'ra.enso_user_id', '=', 'u.id')
            ->where('r.name', 'sop')
            ->select('u.id', 'u.name', 'u.last_name_1', 'u.email')
            ->orderBy('u.name')
            ->get()
            ->map(fn($r) => [
                'id'    => (string) $r->id,
                'name'  => trim("{$r->name} {$r->last_name_1}"),
                'email' => $r->email ?? '',
                'role'  => 'sop',
                'group' => null,
            ])
            ->toArray();

        $sopIds = array_column($sop, 'id');
        $teachers = array_values(array_filter($teachers, fn($t) => !in_array($t['id'], $sopIds)));

        return [...$teachers, ...$sop];
    }

    protected function reportStudentData(string $studentId): array
    {
        $student = EnsoUser::with('studentMetric')->findOrFail($studentId);

        $familyRelations = DB::table('enso_family_student')
            ->join('enso_users as tu', 'enso_family_student.family_id', '=', 'tu.id')
            ->join('enso_relation_types', 'enso_family_student.relationship_type_id', '=', 'enso_relation_types.id')
            ->where('enso_family_student.student_id', $studentId)
            ->select('tu.id', 'tu.name', 'tu.last_name_1', 'tu.email', 'enso_relation_types.type')
            ->orderBy('tu.name')
            ->get()
            ->map(fn($r) => [
                'id'               => (string) $r->id,
                'name'             => trim("{$r->name} {$r->last_name_1}"),
                'email'            => $r->email ?? '',
                'relationshipType' => $r->type,
            ])
            ->toArray();

        return [
            'id'              => (string) $student->id,
            'name'            => $student->fullName(),
            'email'           => $student->email ?? '',
            'group'           => $student->primaryGroup()?->name ?? '—',
            'risk'            => $student->studentMetric?->risk_level,
            'familyRelations' => $familyRelations,
        ];
    }

    protected function reportTrackings(string $studentId): array
    {
        $currentUserId = Auth::id();

        $trackings = EnsoSopTracking::where('student_id', $studentId)
            ->whereNull('deleted_at')
            ->where(fn($q) => $q
                ->where('is_private', false)
                ->orWhereNull('author_id')
                ->orWhere('author_id', $currentUserId)
            )
            ->with('author')
            ->orderByDesc('tracking_date')
            ->get();

        // Adjuntos de todos los seguimientos en una sola consulta (antes, una por seguimiento)
        $filesByTracking = EnsoFile::where('table_name', 'enso_sop_tracking')
            ->whereIn('fk_id', $trackings->pluck('id'))
            ->whereNull('deleted_at')
            ->latest()
            ->get()
            ->groupBy('fk_id');

        return $trackings
            ->map(fn($t) => [
                'id'         => (string) $t->id,
                'date'       => $t->tracking_date?->toDateString() ?? '',
                'notes'      => $t->notes ?? '',
                'isPrivate'  => (bool) $t->is_private,
                'authorName' => $t->author?->fullName() ?? '—',
                'canEdit'    => $currentUserId !== null && (int) $t->author_id === (int) $currentUserId,
                'files'      => ($filesByTracking->get($t->id) ?? collect())
                    ->map(fn($f) => [
                        'id'   => (string) $f->id,
                        'name' => $f->name,
                        'type' => $f->type,
                        'url'  => route('files.tracking.download', $f->id),
                    ])->toArray(),
            ])
            ->toArray();
    }

    protected function reportInsights(string $studentId): array
    {
        return EnsoInsight::where('student_id', $studentId)
            // ->where('type', 'global')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn($i) => [
                'id'      => (string) $i->id,
                'content' => $i->content ?? '',
                'date'    => $i->created_at?->toDateString() ?? '',
                'type'    => $i->type ?? 'global',
                'outdated'    => $i->is_outdated ?? false,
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
                'time'       => (int) round(($s->data['duration'] ?? 0) / 1000),
                'errors'     => (int) ($s->data['numErrors'] ?? 0),
                'date'       => $s->played_at?->format('d/m/Y H:i') ?? '—',
                'is_valid'   => (bool) $s->is_valid,
            ])
            ->toArray();
    }

    protected function reportStudentGroups(string $studentId): array
    {
        // Enso group IDs that the student has via their AD groups (for viaAd flag)
        $adLinkedGroupIds = DB::table('enso_user_ad_groups as uag')
            ->join('enso_groups_ad as ga', 'uag.ad_group_id', '=', 'ga.ad_group_id')
            ->where('uag.user_id', $studentId)
            ->pluck('ga.enso_group_id')
            ->unique()
            ->toArray();

        return DB::table('enso_users_groups as ug')
            ->join('enso_groups as g', 'ug.group_id', '=', 'g.id')
            ->leftJoin('enso_roles_group_assignations as rga', 'rga.enso_group_id', '=', 'g.id')
            ->leftJoin('enso_roles as r', 'rga.role_id', '=', 'r.id')
            ->where('ug.user_id', $studentId)
            ->whereNull('g.deleted_at')
            ->select('g.id', 'g.name', 'g.year', 'r.name as role_name')
            ->orderBy('g.name')
            ->get()
            ->map(function ($g) use ($adLinkedGroupIds) {
                $teachers = DB::table('enso_group_teachers as gt')
                    ->join('enso_users as u', 'gt.teacher_id', '=', 'u.id')
                    ->where('gt.group_id', $g->id)
                    ->select('u.name', 'u.last_name_1')
                    ->get()
                    ->map(fn($u) => trim("{$u->name} {$u->last_name_1}"))
                    ->implode(', ');

                return [
                    'id'       => (string) $g->id,
                    'name'     => $g->name,
                    'year'     => $g->year,
                    'roleName' => $g->role_name,
                    'teachers' => $teachers ?: null,
                    'viaAd'    => in_array($g->id, $adLinkedGroupIds),
                ];
            })
            ->toArray();
    }
}
