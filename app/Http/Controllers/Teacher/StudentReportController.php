<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Http\Controllers\Concerns\LoadsStudentReport;
use Inertia\Inertia;

class StudentReportController extends Controller
{
    use LoadsStudentReport;

    public function show(string $studentId)
    {
        return Inertia::render('Teacher/MyClass/StudentReport', [
            'student'      => $this->reportStudentData($studentId),
            'trackings'    => $this->reportTrackings($studentId),
            'gameSessions' => $this->reportGameSessions($studentId),
            'insights'     => $this->reportInsights($studentId),
            'canEdit'      => false,
            'backUrl'      => '/teacher/students',
        ]);
    }
}
