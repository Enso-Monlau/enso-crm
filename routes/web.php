<?php

use App\Http\Controllers\Admin\CollectionsController as AdminCollectionsController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\GamesController as AdminGamesController;
use App\Http\Controllers\Admin\StudentReportController as AdminStudentReportController;
use App\Http\Controllers\Api\AdminRequestsController;
use App\Http\Controllers\Sop\DashboardController as SopDashboardController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Api\GameSessionsController as ApiGameSessionsController;
use App\Http\Controllers\Auth\ActivationController;
use App\Http\Controllers\Sop\CalendarController;
use App\Http\Controllers\Sop\ChatController as SopChatController;
use App\Http\Controllers\Student\MySpaceController as StudentMySpaceController;
use App\Http\Controllers\Student\SupportRequestController as StudentSupportRequestController;
use App\Http\Controllers\Tutor\DashboardController as TutorDashboardController;
use App\Http\Controllers\Tutor\SessionController as TutorSessionController;
use App\Http\Controllers\Tutor\SupportRequestController as TutorSupportRequestController;
use App\Http\Controllers\Sop\StudentReportController as SopStudentReportController;
use App\Http\Controllers\Teacher\StudentReportController as TeacherStudentReportController;
use App\Http\Controllers\Sop\CollectionsController as SopCollectionsController;
use App\Http\Controllers\Sop\GamesController as SopGamesController;
use App\Http\Controllers\Teacher\CollectionsController as TeacherCollectionsController;
use App\Http\Controllers\Teacher\GamesController as TeacherGamesController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Admin\GroupsController;
use App\Http\Controllers\Admin\RolesController;
use App\Http\Controllers\Admin\UsersController as UsersController;
use App\Http\Controllers\Api\GroupsController as ApiGroupsController;
use App\Http\Controllers\Api\GamesController as ApiGamesController;
use App\Http\Controllers\Api\RolesController as ApiRolesController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\StudentsController as ApiStudentsController;
use App\Http\Controllers\Api\UsersController as ApiUsersController;
use App\Http\Controllers\Sop\GroupsController as SopGroupsController;
use App\Http\Controllers\Sop\StudentsController as SopStudentsController;
use App\Http\Controllers\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Student\GamesController as StudentGamesController;
use App\Http\Controllers\Student\MoodController as StudentMoodController;
use App\Http\Controllers\Teacher\ClassesController as TeacherClassesController;
use App\Http\Controllers\Teacher\StudentsController as TeacherStudentsController;
use App\Models\EnsoFile;
use App\Models\EnsoGame;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;


// Solo en local, no exponer en producción
if (app()->environment('local')) {
    Route::get('/prueba-juegos', fn() => inertia('Games/PruebaJuegos'))->name('prueba.juegos');

}
// ─── Invitados ────────────────────────────────────────────────────────────────

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLoginForm'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.perform');

    Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect'])
        ->name('login.microsoft.redirect');
    Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback'])
        ->name('login.microsoft.callback');

    Route::get('/activate/{token}', [ActivationController::class, 'showForm'])
        ->name('activation.form');

    Route::post('/activate/{token}', [ActivationController::class, 'activate'])
        ->name('activation.submit');
});

// ─── Autenticados ─────────────────────────────────────────────────────────────

Route::middleware('auth')->group(function () {
    Route::get('/', function () {
        return redirect()->to(auth()->user()->dashboardPath());
    })->name('home');

    // Fallback para usuarios sin rol asignado — redirige al inicio
    Route::get('/dashboard', function () {
        $path = auth()->user()?->dashboardPath() ?? '/login';
        return $path === '/dashboard' ? redirect('/login') : redirect($path);
    })->name('dashboard');

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');

    Route::get('/profile', [ProfileController::class, 'show'])->name('profile');
    Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');

    Route::get('/files/tracking/{fileId}', function (string $fileId) {
        $file     = EnsoFile::where('table_name', 'enso_sop_tracking')->findOrFail($fileId);
        $tracking = \App\Models\EnsoSopTracking::with('ensoUser')->find($file->fk_id);
        $ext      = pathinfo($file->name, PATHINFO_EXTENSION);
        $date     = $tracking?->tracking_date?->format('Y-m-d') ?? '';
        $student  = $tracking?->ensoUser?->fullName() ?? '';
        $title    = trim("Seguimiento {$date} - {$student}") ?: $file->name;
        abort_unless(Storage::disk('public')->exists($file->path), 404);
        return Storage::disk('public')->response($file->path, "{$title}.{$ext}");
    })->name('files.tracking.download');
});

// ─── Admin ────────────────────────────────────────────────────────────────────

Route::prefix('/admin')->name('admin.')->middleware(['auth', 'role:admin', 'slug:dashboard.admin'])->group(function () {

    Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');

    Route::prefix('/users')->name('users.')->middleware('slug:users.manage')->group(function () {
        Route::get('/', [UsersController::class, 'index'])->name('index');
        Route::get('/create', [UsersController::class, 'create'])->name('create');
        Route::get('/{id}', [UsersController::class, 'show'])->name('show');
        Route::post('/', [UsersController::class, 'store'])->name('store');
        Route::put('/{id}', [UsersController::class, 'update'])->name('update');
        Route::delete('/{id}', [UsersController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('/groups')->name('groups.')->middleware('slug:groups.manage')->group(function () {
        Route::get('/', [GroupsController::class, 'index'])->name('index');
        Route::get('/create', [GroupsController::class, 'create'])->name('create');
        Route::post('/', [GroupsController::class, 'store'])->name('store');
        Route::put('/{id}', [GroupsController::class, 'update'])->name('update');
        Route::delete('/{id}', [GroupsController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('/roles')->name('roles.')->middleware('slug:roles.manage')->group(function () {
        Route::get('/', [RolesController::class, 'index'])->name('index');
        Route::put('/{id}', [RolesController::class, 'update'])->name('update');
    });

    Route::prefix('/slugs')->name('slugs.')->middleware('slug:roles.manage')->group(function () {
        Route::post('/', [RolesController::class, 'storeSlag'])->name('store');
        Route::delete('/{id}', [RolesController::class, 'destroySlug'])->name('destroy');
    });

    Route::prefix('/users/{id}/report')->name('users.report.')->middleware('slug:users.manage')->group(function () {
        Route::get('/',                           [AdminStudentReportController::class, 'show'])->name('show');
        Route::get('/trackings/create',           [AdminStudentReportController::class, 'createTracking'])->name('trackings.create');
        Route::post('/trackings',                 [AdminStudentReportController::class, 'storeTracking'])->name('trackings.store');
        Route::put('/trackings/{trackingId}',                      [AdminStudentReportController::class, 'updateTracking'])->name('trackings.update');
        Route::delete('/trackings/{trackingId}',                   [AdminStudentReportController::class, 'destroyTracking'])->name('trackings.destroy');
        Route::delete('/trackings/{trackingId}/files/{fileId}',    [AdminStudentReportController::class, 'destroyFile'])->name('trackings.files.destroy');
    });

    Route::prefix('/exercises')->name('exercises.')->middleware('slug:exercises.manage')->group(function () {
        Route::get('/', [AdminGamesController::class, 'index'])->name('index');
        Route::put('/{id}', [AdminGamesController::class, 'update'])->name('update');
    });

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
        Route::get('/', [AdminCollectionsController::class, 'index'])->name('index');
        Route::get('/create', [AdminCollectionsController::class, 'create'])->name('create');
        Route::get('/{id}/edit', [AdminCollectionsController::class, 'edit'])->name('edit');
        Route::post('/', [AdminCollectionsController::class, 'store'])->name('store');
        Route::put('/{id}', [AdminCollectionsController::class, 'update'])->name('update');
        Route::delete('/{id}', [AdminCollectionsController::class, 'destroy'])->name('destroy');
    });

    Route::get('/files', fn() => Inertia::render('Admin/Files', []))->name('files');
    Route::get('/settings', fn() => Inertia::render('Admin/Settings', []))->name('settings');
});

// ─── SOP ──────────────────────────────────────────────────────────────────────

Route::prefix('/sop')->name('sop.')->middleware(['auth', 'role:sop', 'slug:dashboard.sop'])->group(function () {

    Route::get('/dashboard', [SopDashboardController::class, 'index'])->name('dashboard');

    Route::get('/calendar', [CalendarController::class, 'index'])->name('calendar');

    Route::prefix('/students/{id}/report')->name('students.report.')->middleware('slug:support.manage')->group(function () {
        Route::get('/',                          [SopStudentReportController::class, 'show'])->name('show');
        Route::get('/trackings/create',          [SopStudentReportController::class, 'createTracking'])->name('trackings.create');
        Route::post('/trackings',                [SopStudentReportController::class, 'storeTracking'])->name('trackings.store');
        Route::put('/trackings/{trackingId}',                     [SopStudentReportController::class, 'updateTracking'])->name('trackings.update');
        Route::delete('/trackings/{trackingId}',                  [SopStudentReportController::class, 'destroyTracking'])->name('trackings.destroy');
        Route::delete('/trackings/{trackingId}/files/{fileId}',   [SopStudentReportController::class, 'destroyFile'])->name('trackings.files.destroy');
    });

    Route::prefix('/cases')->name('cases.')->middleware('slug:support.manage')->group(function () {
        Route::get('/students', [SopStudentsController::class, 'index'])->name('students');
        Route::get('/groups',              [SopGroupsController::class, 'index']  )->name('groups');
        Route::get('/groups/create',       [SopGroupsController::class, 'create'] )->name('groups.create');
        Route::post('/groups',             [SopGroupsController::class, 'store']  )->name('groups.store');
        Route::put('/groups/{id}',         [SopGroupsController::class, 'update'] )->name('groups.update');
        Route::delete('/groups/{id}',      [SopGroupsController::class, 'destroy'])->name('groups.destroy');
    });

    Route::get('/chat/{caseId?}', [SopChatController::class, 'index'])
        ->middleware('slug:chat.access')->name('chat');
    Route::post('/chat/{caseId}/messages', [SopChatController::class, 'sendMessage'])
        ->middleware('slug:chat.access')->name('chat.message');
    Route::post('/chat/{caseId}/close', [SopChatController::class, 'close'])
        ->middleware('slug:chat.access')->name('chat.close');

    Route::prefix('/exercises')->name('exercises.')->middleware('slug:exercises.manage')->group(function () {
        Route::get('/', [SopGamesController::class, 'index'])->name('index');
        Route::put('/{id}', [SopGamesController::class, 'update'])->name('update');
    });

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
        Route::get('/', [SopCollectionsController::class, 'index'])->name('index');
        Route::get('/create', [SopCollectionsController::class, 'create'])->name('create');
        Route::get('/{id}/edit', [SopCollectionsController::class, 'edit'])->name('edit');
        Route::post('/', [SopCollectionsController::class, 'store'])->name('store');
        Route::put('/{id}', [SopCollectionsController::class, 'update'])->name('update');
        Route::delete('/{id}', [SopCollectionsController::class, 'destroy'])->name('destroy');
    });
});

// ─── Teacher ──────────────────────────────────────────────────────────────────

Route::prefix('/teacher')->name('teacher.')->middleware(['auth', 'role:teacher', 'slug:dashboard.teacher'])->group(function () {

    Route::get('/dashboard', [TeacherDashboardController::class, 'index'])->name('dashboard');

    Route::prefix('/classes')->name('classes')->middleware('slug:students.view')->group(function () {
        Route::get('/',  [TeacherClassesController::class,  'index'])->name('classes');
    });

    Route::prefix('/students')->name('students')->middleware('slug:students.view')->group(function () {
            Route::get('/', [TeacherStudentsController::class, 'index'])->name('students');
    });



    Route::get('/students/{id}/report', [TeacherStudentReportController::class, 'show'])
        ->middleware('slug:students.view')
        ->name('students.report');

    Route::prefix('/exercises')->name('exercises.')->middleware('slug:exercises.view')->group(function () {
        Route::get('/', [TeacherGamesController::class, 'index'])->name('index');
    });

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
        Route::get('/', [TeacherCollectionsController::class, 'index'])->name('index');
        Route::get('/{id}/edit', [TeacherCollectionsController::class, 'edit'])->name('edit');
        Route::put('/{id}', [TeacherCollectionsController::class, 'update'])->name('update');
    });
});

// ─── Student ──────────────────────────────────────────────────────────────────

Route::prefix('/student')->name('student.')->middleware(['auth', 'role:student', 'slug:dashboard.student'])->group(function () {

    Route::get('/dashboard', [StudentDashboardController::class, 'index'])->name('dashboard');
    Route::post('/mood',     [StudentMoodController::class,    'store'])->name('mood.store');
    Route::post('/game/{collectionGameId}/result', [StudentGamesController::class, 'result'])->name('game.result');

    Route::get('/my-space', [StudentMySpaceController::class, 'index'])
        ->middleware('slug:support.request')->name('my-space');

    Route::post('/support-request', [StudentSupportRequestController::class, 'store'])
        ->middleware('slug:support.request')->name('support-request.store');

    Route::post('/support-request/{id}/messages', [StudentSupportRequestController::class, 'sendMessage'])
        ->middleware('slug:support.request')->name('support-request.message');
    Route::post('/support-request/{id}/close', [StudentSupportRequestController::class, 'close'])
        ->middleware('slug:support.request')->name('support-request.close');
});

// ─── Family (Tutor legal) ─────────────────────────────────────────────────────

Route::prefix('/family')->name('family.')->middleware(['auth', 'role:tutor', 'slug:dashboard.tutor'])->group(function () {

    Route::get('/dashboard', [TutorDashboardController::class, 'index'])->name('dashboard');

    Route::post('/chat-requests/{id}/approve', [TutorSupportRequestController::class, 'approve'])
        ->name('chat-requests.approve');
    Route::post('/chat-requests/{id}/reject', [TutorSupportRequestController::class, 'reject'])
        ->name('chat-requests.reject');

    Route::post('/sessions/{id}/approve', [TutorSessionController::class, 'approve'])
        ->name('sessions.approve');
    Route::post('/sessions/{id}/reject', [TutorSessionController::class, 'reject'])
        ->name('sessions.reject');
});


// ─── API JSON (SlideOvers y búsquedas) ───────────────────────────────────────

Route::prefix('/api')->name('api.')->middleware(['auth'])->group(function () {
    Route::get('/users/search',        [SearchController::class, 'users'])->name('users.search');
    Route::get('/groups/search',       [SearchController::class, 'groups'])->name('groups.search');
    Route::get('/ad-groups/search',    [SearchController::class, 'adGroups'])->name('ad-groups.search');
    Route::get('/slugs/search',        [SearchController::class, 'slugs'])->name('slugs.search');
    Route::get('/collections/search',  [SearchController::class, 'collections'])->name('collections.search');

    Route::get('/users/{id}',                      [ApiUsersController::class,    'show'])->name('users.show');
    Route::get('/groups/{id}',                     [ApiGroupsController::class,   'show'])->name('groups.show');
    Route::get('/groups/{id}/collections',         [ApiGroupsController::class,   'collections'])->name('groups.collections');
    Route::put('/groups/{id}/collections',         [ApiGroupsController::class,   'updateCollections'])->name('groups.collections.update');
    Route::get('/roles/{id}',                      [ApiRolesController::class,    'show'])->name('roles.show');
    Route::get('/students/{id}',                   [ApiStudentsController::class, 'show'])->name('students.show');
    Route::post('/students/{id}/tracking',         [ApiStudentsController::class, 'storeTracking'])->name('students.tracking.store');
    Route::get('/students/{id}/collections',       [ApiStudentsController::class, 'collections'])->name('students.collections');
    Route::put('/students/{id}/collections',       [ApiStudentsController::class, 'updateCollections'])->name('students.collections.update');

    // Resultado de juego (JSON — usado por Play.tsx en modo componente React)
    Route::post('/games/{collectionGameId}/result', [ApiGamesController::class, 'result'])->name('games.result');

    // Sesiones de juego
    Route::patch('/game-sessions/{sessionId}/is-valid', [ApiGameSessionsController::class, 'toggleValidity'])->name('game-sessions.toggle-validity');

    Route::post('/appointments', [CalendarController::class, 'store']);
    Route::put('/appointments/{id}', [CalendarController::class, 'update']);
    Route::delete('/appointments/{id}', [CalendarController::class, 'destroy']);

    // Solicitudes al administrador (cualquier rol autenticado puede enviar)
    Route::post('/admin-requests', [AdminRequestsController::class, 'store'])->name('admin-requests.store');
});

// Cambio de estado de solicitud admin (solo admin)
Route::patch('/api/admin-requests/{id}/status', [AdminRequestsController::class, 'updateStatus'])
    ->middleware(['auth', 'role:admin'])
    ->name('api.admin-requests.status');
