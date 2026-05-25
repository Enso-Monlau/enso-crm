<?php

namespace App\Http\Controllers\Sop;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Concerns\LoadsGroupReport;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class GroupReportController extends Controller
{
    use LoadsGroupReport;

    public function show(string $groupId)
    {
        $numericId = str_starts_with($groupId, 'enso-') ? substr($groupId, 5) : $groupId;

        $myStudentIds = DB::table('enso_users_groups')
            ->whereIn('group_id', $this->myManagedGroupIds())
            ->pluck('user_id')
            ->map(fn($id) => (string) $id)
            ->unique();

        $members = collect($this->reportGroupMembers($groupId))
            ->map(fn($m) => [...$m, 'isMine' => $myStudentIds->contains($m['id'])])
            ->toArray();

        return Inertia::render('Sop/Cases/GroupReport', [
            'group'                => $this->reportGroupData($groupId),
            'members'              => $members,
            'collections'          => $this->reportGroupCollections($groupId),
            'canManageCollections' => true,
            'studentReportBase'    => '/sop/students',
            'backUrl'              => '/sop/cases/groups',
            'groupNumericId'       => $numericId,
        ]);
    }
}
