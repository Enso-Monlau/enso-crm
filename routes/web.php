<?php

use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\StudentReportController as AdminStudentReportController;
use App\Http\Controllers\Api\AdminRequestsController;
use App\Http\Controllers\Sop\DashboardController as SopDashboardController;
use App\Http\Controllers\Teacher\DashboardController as TeacherDashboardController;
use App\Http\Controllers\Api\GameSessionsController as ApiGameSessionsController;
use App\Http\Controllers\Auth\ActivationController;
use App\Http\Controllers\Sop\CalendarController;
use App\Http\Controllers\Sop\ChatController as SopChatController;
use App\Http\Controllers\Student\MySpaceController as StudentMySpaceController;
use App\Http\Controllers\Student\AppointmentController as StudentAppointmentController;
use App\Http\Controllers\Student\SupportRequestController as StudentSupportRequestController;
use App\Http\Controllers\Family\DashboardController as FamilyDashboardController;
use App\Http\Controllers\Family\SessionController as FamilySessionController;
use App\Http\Controllers\Family\SupportRequestController as FamilySupportRequestController;
use App\Http\Controllers\Sop\StudentReportController as SopStudentReportController;
use App\Http\Controllers\Teacher\StudentReportController as TeacherStudentReportController;
use App\Http\Controllers\Sop\CollectionsController as SopCollectionsController;
use App\Http\Controllers\Sop\GamesController as SopGamesController;
use App\Http\Controllers\Teacher\CollectionsController as TeacherCollectionsController;
use App\Http\Controllers\Teacher\GamesController as TeacherGamesController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Admin\GroupsController as AdminGroupsController;
use App\Http\Controllers\Admin\RequestsController as AdminRequestsPageController;
use App\Http\Controllers\Admin\RolesController;
use App\Http\Controllers\Admin\UsersController as UsersController;
use App\Http\Controllers\Api\GroupsController as ApiGroupsController;
use App\Http\Controllers\Api\GamesController as ApiGamesController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\RolesController as ApiRolesController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\StudentsController as ApiStudentsController;
use App\Http\Controllers\Api\UsersController as ApiUsersController;
use App\Http\Controllers\Sop\GroupsController as SopGroupsController;
use App\Http\Controllers\Sop\GroupReportController as SopGroupReportController;
use App\Http\Controllers\Sop\StudentsController as SopStudentsController;
use App\Http\Controllers\Student\DashboardController as StudentDashboardController;
use App\Http\Controllers\Student\GamesController as StudentGamesController;
use App\Http\Controllers\Student\MoodController as StudentMoodController;
use App\Http\Controllers\Teacher\ClassesController as TeacherClassesController;
use App\Http\Controllers\Teacher\ClassReportController as TeacherClassReportController;
use App\Http\Controllers\Teacher\ReferralController as TeacherReferralController;
use App\Http\Controllers\Teacher\StudentsController as TeacherStudentsController;
use App\Http\Controllers\Sop\ReferralController as SopReferralController;
use App\Http\Controllers\TrackingFileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;


// Solo en local, no exponer en producción
if (app()->environment('local')) {
    Route::get('/prueba-juegos', fn() => inertia('Games/PruebaJuegos'))->name('prueba.juegos');

}
// ─── Invitados ────────────────────────────────────────────────────────────────

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLoginForm'])->name('login');
    // Máx. 5 intentos por minuto e IP contra fuerza bruta
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:login')
        ->name('login.perform');

    Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect'])
        ->name('login.microsoft.redirect');
    Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback'])
        ->name('login.microsoft.callback');

    Route::get('/activate/{token}', [ActivationController::class, 'showForm'])
        ->name('activation.form');

    Route::post('/activate/{token}', [ActivationController::class, 'activate'])
        ->middleware('throttle:activation')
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

    // Archivos de seguimiento: solo personal SOP/profesorado, respetando seguimientos privados
    Route::get('/files/tracking/{fileId}', [TrackingFileController::class, 'download'])
        ->middleware('role:sop,teacher')
        ->name('files.tracking.download');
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

    Route::prefix('/roles')->name('roles.')->middleware('slug:roles.manage')->group(function () {
        Route::get('/', [RolesController::class, 'index'])->name('index');
        Route::put('/{id}', [RolesController::class, 'update'])->name('update');
    });

    Route::prefix('/slugs')->name('slugs.')->middleware('slug:roles.manage')->group(function () {
        Route::post('/', [RolesController::class, 'storeSlag'])->name('store');
        Route::delete('/{id}', [RolesController::class, 'destroySlug'])->name('destroy');
    });

    Route::prefix('/groups')->name('groups.')->middleware('slug:users.manage')->group(function () {
        Route::get('/',          [AdminGroupsController::class, 'index']  )->name('index');
        Route::get('/create',    [AdminGroupsController::class, 'create'] )->name('create');
        Route::post('/',         [AdminGroupsController::class, 'store']  )->name('store');
        Route::put('/{id}',      [AdminGroupsController::class, 'update'] )->name('update');
        Route::delete('/{id}',   [AdminGroupsController::class, 'destroy'])->name('destroy');
    });

    Route::get('/requests', [AdminRequestsPageController::class, 'index'])->name('requests');

    Route::get('/files', fn() => Inertia::render('Admin/Files', []))->name('files');
    Route::get('/settings', fn() => Inertia::render('Admin/Settings', []))->name('settings');
});

// ─── SOP ──────────────────────────────────────────────────────────────────────

Route::prefix('/sop')->name('sop.')->middleware(['auth', 'role:sop', 'slug:dashboard.sop'])->group(function () {

    Route::get('/dashboard', [SopDashboardController::class, 'index'])->name('dashboard');

    Route::get('/calendar', [CalendarController::class, 'index'])->name('calendar');
    Route::post('/calendar/{id}/confirm',        [CalendarController::class, 'confirm'])->name('calendar.confirm');
    Route::post('/calendar/{id}/reject-request', [CalendarController::class, 'rejectRequest'])->name('calendar.reject-request');

    Route::prefix('/students/{id}/report')->name('students.report.')->middleware('slug:support.manage')->group(function () {
        Route::get('/',                          [SopStudentReportController::class, 'show'])->name('show');
        Route::get('/trackings/create',          [SopStudentReportController::class, 'createTracking'])->name('trackings.create');
        Route::post('/trackings',                [SopStudentReportController::class, 'storeTracking'])->name('trackings.store');
        Route::put('/trackings/{trackingId}',                     [SopStudentReportController::class, 'updateTracking'])->name('trackings.update');
        Route::delete('/trackings/{trackingId}',                  [SopStudentReportController::class, 'destroyTracking'])->name('trackings.destroy');
        Route::delete('/trackings/{trackingId}/files/{fileId}',   [SopStudentReportController::class, 'destroyFile'])->name('trackings.files.destroy');
    });

    Route::prefix('/cases')->name('cases.')->middleware('slug:support.manage')->group(function () {
        Route::get('/students',    [SopStudentsController::class, 'index'])->name('students');
        Route::get('/referrals',   [SopReferralController::class, 'index'])->name('referrals');
        Route::get('/groups',              [SopGroupsController::class,      'index']  )->name('groups');
        Route::get('/groups/create',       [SopGroupsController::class,      'create'] )->name('groups.create');
        Route::get('/groups/{id}',         [SopGroupReportController::class, 'show']   )->name('groups.show');
        Route::post('/groups',             [SopGroupsController::class,      'store']  )->name('groups.store');
        Route::put('/groups/{id}',         [SopGroupsController::class,      'update'] )->name('groups.update');
        Route::delete('/groups/{id}',      [SopGroupsController::class,      'destroy'])->name('groups.destroy');
    });

    Route::post('/referrals/{id}/resolve', [SopReferralController::class, 'resolve'])->name('referrals.resolve');
    Route::post('/referrals/{id}/dismiss', [SopReferralController::class, 'dismiss'])->name('referrals.dismiss');

    Route::get('/chat/{caseId?}', [SopChatController::class, 'index'])
        ->middleware('slug:chat.access')->name('chat');
    Route::post('/chat/initiate', [SopChatController::class, 'initiate'])
        ->middleware('slug:chat.access')->name('chat.initiate');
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
        Route::get('/',        [TeacherClassesController::class,     'index'] )->name('classes');
        Route::put('/{id}',    [TeacherClassesController::class,     'update'])->name('classes.update');
        Route::get('/{id}',    [TeacherClassReportController::class, 'show']  )->middleware('teacher.scope:group')->name('classes.show');
    });

    Route::prefix('/students')->name('students')->middleware('slug:students.view')->group(function () {
            Route::get('/', [TeacherStudentsController::class, 'index'])->name('students');
    });



    Route::prefix('/students/{id}/report')->name('students.report.')->middleware(['slug:students.view', 'teacher.scope:student'])->group(function () {
        Route::get('/',                                          [TeacherStudentReportController::class, 'show'])->name('show');
        Route::get('/trackings/create',                          [TeacherStudentReportController::class, 'createTracking'])->name('trackings.create');
        Route::post('/trackings',                                [TeacherStudentReportController::class, 'storeTracking'])->name('trackings.store');
        Route::put('/trackings/{trackingId}',                    [TeacherStudentReportController::class, 'updateTracking'])->name('trackings.update');
        Route::delete('/trackings/{trackingId}',                 [TeacherStudentReportController::class, 'destroyTracking'])->name('trackings.destroy');
        Route::delete('/trackings/{trackingId}/files/{fileId}',  [TeacherStudentReportController::class, 'destroyFile'])->name('trackings.files.destroy');
    });

    Route::prefix('/exercises')->name('exercises.')->middleware('slug:exercises.view')->group(function () {
        Route::get('/', [TeacherGamesController::class, 'index'])->name('index');
    });

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.view')->group(function () {
        Route::get('/', [TeacherCollectionsController::class, 'index'])->name('index');
        Route::get('/{id}/edit', [TeacherCollectionsController::class, 'edit'])->name('edit');
    });

    Route::post('/referrals', [TeacherReferralController::class, 'store'])
        ->middleware('slug:students.view')->name('referrals.store');
});

// ─── Student ──────────────────────────────────────────────────────────────────

Route::prefix('/student')->name('student.')->middleware(['auth', 'role:student', 'slug:dashboard.student'])->group(function () {

    Route::get('/dashboard', [StudentDashboardController::class, 'index'])->name('dashboard');
    Route::post('/mood',     [StudentMoodController::class,    'store'])->name('mood.store');
    Route::post('/game/{collectionGameId}/result', [StudentGamesController::class, 'result'])->name('game.result');

    Route::get('/my-space', [StudentMySpaceController::class, 'index'])
        ->middleware('slug:support.request')->name('my-space');

    Route::post('/appointment-request', [StudentAppointmentController::class, 'store'])
        ->middleware('slug:support.request')->name('appointment-request.store');

    Route::post('/support-request', [StudentSupportRequestController::class, 'store'])
        ->middleware('slug:support.request')->name('support-request.store');

    Route::post('/support-request/{id}/messages', [StudentSupportRequestController::class, 'sendMessage'])
        ->middleware('slug:support.request')->name('support-request.message');
    Route::post('/support-request/{id}/close', [StudentSupportRequestController::class, 'close'])
        ->middleware('slug:support.request')->name('support-request.close');
});

// ─── Family (Familiar legal) ──────────────────────────────────────────────────

Route::prefix('/family')->name('family.')->middleware(['auth', 'role:family', 'slug:dashboard.family'])->group(function () {

    Route::get('/dashboard', [FamilyDashboardController::class, 'index'])->name('dashboard');

    Route::post('/chat-requests',              [FamilySupportRequestController::class, 'store'])
        ->name('chat-requests.store');
    Route::post('/chat-requests/{id}/approve', [FamilySupportRequestController::class, 'approve'])
        ->name('chat-requests.approve');
    Route::post('/chat-requests/{id}/reject',  [FamilySupportRequestController::class, 'reject'])
        ->name('chat-requests.reject');

    Route::post('/sessions',              [FamilySessionController::class, 'store'])
        ->name('sessions.store');
    Route::post('/sessions/{id}/approve', [FamilySessionController::class, 'approve'])
        ->name('sessions.approve');
    Route::post('/sessions/{id}/reject',  [FamilySessionController::class, 'reject'])
        ->name('sessions.reject');

    Route::post('/appointment-requests/{id}/approve', [FamilySessionController::class, 'approveReferral'])
        ->name('appointment-requests.approve');
    Route::post('/appointment-requests/{id}/reject',  [FamilySessionController::class, 'rejectReferral'])
        ->name('appointment-requests.reject');
});


// ─── API JSON (SlideOvers y búsquedas) ───────────────────────────────────────
//
// Cada subgrupo declara explícitamente qué roles pueden usarlo. Ninguna ruta
// /api debe quedar protegida solo por 'auth': alumnos y familias también
// están autenticados.

Route::prefix('/api')->name('api.')->middleware(['auth'])->group(function () {

    // Solicitudes al administrador (cualquier rol autenticado puede enviar)
    Route::post('/admin-requests', [AdminRequestsController::class, 'store'])->name('admin-requests.store');

    // ── Solo admin: gestión de usuarios, roles y permisos ────────────────────
    Route::middleware('role:admin')->group(function () {
        Route::get('/slugs/search',                    [SearchController::class,      'slugs'])->name('slugs.search');
        // whereNumber: si no, '/users/search' (más abajo, para SOP y profesorado) cae aquí y da 403
        Route::get('/users/{id}',                      [ApiUsersController::class,    'show'])->whereNumber('id')->name('users.show');
        Route::post('/users/{id}/resend-invitation',   [ApiUsersController::class,    'resendInvitation'])->whereNumber('id')->name('users.resend-invitation');
        Route::get('/roles/{id}',                      [ApiRolesController::class,    'show'])->name('roles.show');
        Route::get('/roles/{id}/members',              [ApiRolesController::class,    'members'])->name('roles.members');
        Route::post('/roles/{id}/members',             [ApiRolesController::class,    'addMember'])->name('roles.members.store');
        Route::delete('/roles/{id}/members/{userId}',  [ApiRolesController::class,    'removeMember'])->name('roles.members.destroy');
        Route::get('/roles/{id}/ad-groups',                [ApiRolesController::class, 'adGroups'])->name('roles.adGroups.index');
        Route::post('/roles/{id}/ad-groups',               [ApiRolesController::class, 'addAdGroup'])->name('roles.adGroups.store');
        Route::delete('/roles/{id}/ad-groups/{adGroupId}', [ApiRolesController::class, 'removeAdGroup'])->name('roles.adGroups.destroy');
    });

    // ── Personal del centro (admin, SOP, profesorado): búsquedas y grupos ────
    Route::middleware('role:admin,sop,teacher')->group(function () {
        Route::get('/users/search',        [SearchController::class, 'users'])->name('users.search');
        Route::get('/groups/search',       [SearchController::class, 'groups'])->name('groups.search');
        Route::get('/ad-groups/search',    [SearchController::class, 'adGroups'])->name('ad-groups.search');
        Route::get('/collections/search',  [SearchController::class, 'collections'])->name('collections.search');
        Route::get('/groups/{id}',         [ApiGroupsController::class, 'show'])->name('groups.show');
    });

    // ── SOP y profesorado: expediente del alumno, colecciones e informes ─────
    Route::middleware('role:sop,teacher')->group(function () {
        Route::get('/groups/{id}/collections',         [ApiGroupsController::class,   'collections'])->middleware('teacher.scope:group')->name('groups.collections');
        Route::put('/groups/{id}/collections',         [ApiGroupsController::class,   'updateCollections'])->middleware('teacher.scope:group')->name('groups.collections.update');
        // El profesorado solo accede a alumnado de sus grupos
        Route::middleware('teacher.scope:student')->group(function () {
            Route::get('/students/{id}',                   [ApiStudentsController::class, 'show'])->whereNumber('id')->name('students.show');
            Route::post('/students/{id}/tracking',         [ApiStudentsController::class, 'storeTracking'])->name('students.tracking.store');
            Route::get('/students/{id}/collections',       [ApiStudentsController::class, 'collections'])->name('students.collections');
            Route::put('/students/{id}/collections',       [ApiStudentsController::class, 'updateCollections'])->name('students.collections.update');
            Route::post('/students/{id}/analyze-insight',  [ApiStudentsController::class, 'analyzeInsight'])->name('students.analyze-insight');
            Route::post('/students/{id}/reports',          [ReportController::class, 'generate'])->name('students.reports.generate');
            Route::get('/students/{id}/reports',           [ReportController::class, 'index'])->name('students.reports.index');
            Route::get('/students/{id}/reports/{reportId}/download', [ReportController::class, 'download'])->name('students.reports.download');
        });
    });

    // ── SOP y admin: validez de sesiones de juego ────────────────────────────
    Route::patch('/game-sessions/{sessionId}/is-valid', [ApiGameSessionsController::class, 'toggleValidity'])
        ->middleware('role:sop,admin')
        ->name('game-sessions.toggle-validity');

    // ── Solo SOP: calendario de citas y chat ─────────────────────────────────
    Route::middleware('role:sop')->group(function () {
        Route::get('/students/search-for-chat', [ApiStudentsController::class, 'searchForChat'])->name('students.search-for-chat');
        Route::post('/appointments',            [CalendarController::class, 'store'])->name('appointments.store');
        Route::put('/appointments/{id}',        [CalendarController::class, 'update'])->name('appointments.update');
        Route::delete('/appointments/{id}',     [CalendarController::class, 'destroy'])->name('appointments.destroy');
    });

    // Resultado de juego (JSON — usado por Play.tsx en modo componente React).
    // Lo envía el propio alumno; el controlador usa siempre Auth::id().
    Route::post('/games/{collectionGameId}/result', [ApiGamesController::class, 'result'])
        ->middleware('role:student')
        ->name('games.result');
});

// Cambio de estado de solicitud admin (solo admin)
Route::patch('/api/admin-requests/{id}/status', [AdminRequestsController::class, 'updateStatus'])
    ->middleware(['auth', 'role:admin'])
    ->name('api.admin-requests.status');
