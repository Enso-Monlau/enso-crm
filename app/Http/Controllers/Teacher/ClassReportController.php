<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Concerns\LoadsGroupReport;
use Inertia\Inertia;

class ClassReportController extends Controller
{
    use LoadsGroupReport;

    public function show(string $groupId)
    {
        $numericId  = str_starts_with($groupId, 'enso-') ? substr($groupId, 5) : $groupId;
        $myGroupIds = $this->myManagedGroupIds();

        abort_unless($myGroupIds->contains((int) $numericId), 403);

        return Inertia::render('Teacher/MyClass/ClassReport', [
            'group'                => $this->reportGroupData($groupId),
            'members'              => $this->reportGroupMembers($groupId),
            'collections'          => $this->reportGroupCollections($groupId),
            'canManageCollections' => false,
            'studentReportBase'    => '/teacher/students',
            'backUrl'              => '/teacher/classes',
            'groupNumericId'       => $numericId,
        ]);
    }
}
