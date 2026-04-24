<?php

use App\Http\Controllers\Admin\GamesController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use App\Http\Controllers\Admin\GroupsController;
use App\Http\Controllers\Admin\RolesController;
use App\Http\Controllers\Admin\UsersController as UsersController;
use App\Http\Controllers\Api\GroupsController as ApiGroupsController;
use App\Http\Controllers\Api\RolesController as ApiRolesController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\UsersController as ApiUsersController;
use App\Models\EnsoGame;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Route;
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
});

// ─── Autenticados ─────────────────────────────────────────────────────────────

Route::middleware('auth')->group(function () {
    Route::get('/', function () {
        return redirect()->to(auth()->user()->dashboardPath());
    })->name('home');

    Route::get('/dashboard', fn() => Inertia::render('Dashboard'))->name('dashboard');

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
});

// ─── Admin ────────────────────────────────────────────────────────────────────

Route::prefix('/admin')->name('admin.')->middleware(['auth', 'role:admin', 'slug:dashboard.admin'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Admin/Dashboard', [
        'totalUsers' => EnsoUser::count(),
        'totalGames' => EnsoGame::count(),
        'activeAlerts' => 0,
        'systemStatus' => 'OK',
        'logs' => [],
    ]))->name('dashboard');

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

    // Route::get('/exercises', fn () => Inertia::render('Admin/Library/Exercises', [
    //     'games'      => [],
    //     'categories' => [],
    //     'filters'    => [],
    // ]))->middleware('slug:exercises.view')->name('exercises.index');

    Route::get('/exercises', [GamesController::class, 'index'])
        ->middleware('slug:exercises.view')
        ->name('exercises.index');

    // Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
    //     Route::get('/',          fn () => Inertia::render('Admin/Library/Collections', [
    //         'collections' => [],
    //         'filters'     => [],
    //     ]))->name('index');
    //     Route::get('/create',    fn () => Inertia::render('Admin/Library/CollectionForm', [
    //         'availableGames' => [],
    //     ]))->name('create');
    //     Route::get('/{id}/edit', fn (string $id) => Inertia::render('Admin/Library/CollectionForm', [
    //         'collection'     => ['id' => $id, 'title' => '', 'description' => '', 'tags' => [], 'groups' => [], 'games' => []],
    //         'availableGames' => [],
    //     ]))->name('edit');
    //     Route::post('/',         fn () => response()->json([], 501))->name('store');
    //     Route::put('/{id}',      fn () => response()->json([], 501))->name('update');
    //     Route::delete('/{id}',   fn () => response()->json([], 501))->name('destroy');
    // });

    Route::prefix('/collections')->middleware('slug:collections.manage')->group(function () {
        Route::resource('/', \App\Http\Controllers\Admin\CollectionsController::class)
            ->names('collections')
            ->parameters(['' => 'collection']);
    });

    Route::get('/files', fn() => Inertia::render('Admin/Files', []))->name('files');
    Route::get('/settings', fn() => Inertia::render('Admin/Settings', []))->name('settings');
});

// ─── SOP ──────────────────────────────────────────────────────────────────────

Route::prefix('/sop')->name('sop.')->middleware(['auth', 'role:sop', 'slug:dashboard.sop'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Sop/Dashboard', [
        'riskAlerts' => [],
    ]))->name('dashboard');

    Route::get('/calendar', fn() => Inertia::render('Sop/Calendar', [
        'appointments' => [],
    ]))->name('calendar');

    Route::prefix('/cases')->name('cases.')->middleware('slug:support.manage')->group(function () {
        Route::get('/students', fn() => Inertia::render('Sop/Cases/Students', [
            'cases' => [],
        ]))->name('students');
        Route::get('/groups', fn() => Inertia::render('Sop/Cases/Groups', [
            'groups' => [],
        ]))->name('groups');
    });

    Route::get('/chat/{caseId?}', fn(string $caseId = null) => Inertia::render('Sop/Chat', [
        'caseId' => $caseId,
    ]))->middleware('slug:chat.access')->name('chat');

    Route::get('/exercises', fn() => Inertia::render('Sop/Library/Exercises', [
        'games' => [],
        'categories' => [],
        'filters' => [],
    ]))->middleware('slug:exercises.view')->name('exercises.index');

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
        Route::get('/', fn() => Inertia::render('Sop/Library/Collections', [
            'collections' => [],
            'filters' => [],
        ]))->name('index');
        Route::get('/create', fn() => Inertia::render('Sop/Library/CollectionForm', [
            'availableGames' => [],
        ]))->name('create');
        Route::get('/{id}/edit', fn(string $id) => Inertia::render('Sop/Library/CollectionForm', [
            'collection' => ['id' => $id, 'title' => '', 'description' => '', 'tags' => [], 'groups' => [], 'games' => []],
            'availableGames' => [],
        ]))->name('edit');
        Route::post('/', fn() => response()->json([], 501))->name('store');
        Route::put('/{id}', fn() => response()->json([], 501))->name('update');
        Route::delete('/{id}', fn() => response()->json([], 501))->name('destroy');
    });
});

// ─── Teacher ──────────────────────────────────────────────────────────────────

Route::prefix('/teacher')->name('teacher.')->middleware(['auth', 'role:teacher', 'slug:dashboard.teacher'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Teacher/Dashboard', [
        'todayStudents' => [],
    ]))->name('dashboard');

    Route::prefix('/my-class')->name('my-class.')->middleware('slug:students.view')->group(function () {
        Route::get('/classes', fn() => Inertia::render('Teacher/MyClass/MyClasses', [
            'classes' => [],
        ]))->name('classes');
        Route::get('/students', fn() => Inertia::render('Teacher/MyClass/MyStudents', [
            'students' => [],
        ]))->name('students');
    });

    Route::get('/exercises', fn() => Inertia::render('Teacher/Library/Exercises', [
        'games' => [],
        'categories' => [],
        'filters' => [],
    ]))->middleware('slug:exercises.view')->name('exercises.index');

    Route::prefix('/collections')->name('collections.')->middleware('slug:collections.manage')->group(function () {
        Route::get('/', fn() => Inertia::render('Teacher/Library/Collections', [
            'collections' => [],
            'filters' => [],
        ]))->name('index');
        Route::get('/create', fn() => Inertia::render('Teacher/Library/CollectionForm', [
            'availableGames' => [],
        ]))->name('create');
        Route::get('/{id}/edit', fn(string $id) => Inertia::render('Teacher/Library/CollectionForm', [
            'collection' => ['id' => $id, 'title' => '', 'description' => '', 'tags' => [], 'groups' => [], 'games' => []],
            'availableGames' => [],
        ]))->name('edit');
        Route::post('/', fn() => response()->json([], 501))->name('store');
        Route::put('/{id}', fn() => response()->json([], 501))->name('update');
        Route::delete('/{id}', fn() => response()->json([], 501))->name('destroy');
    });
});

// ─── Student ──────────────────────────────────────────────────────────────────

Route::prefix('/student')->name('student.')->middleware(['auth', 'role:student', 'slug:dashboard.student'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Student/Dashboard', [
        'studentName' => auth()->user()->name ?? auth()->user()->email,
        'todayMood' => null,
        'pendingGames' => [],
        'weekActivity' => [],
        'monthActivity' => [],
    ]))->name('dashboard');

    Route::get('/my-space', fn() => Inertia::render('Student/MySpace', [
        'supportRequest' => null,
        'chatActive' => false,
    ]))->middleware('slug:support.request')->name('my-space');
});

// ─── Family (Tutor legal) ─────────────────────────────────────────────────────

Route::prefix('/family')->name('family.')->middleware(['auth', 'role:tutor', 'slug:dashboard.tutor'])->group(function () {

    Route::get('/dashboard', fn() => Inertia::render('Tutor/Dashboard', [
        'student' => ['id' => '', 'name' => '', 'group' => '', 'stage' => '', 'relationshipType' => ''],
        'chatRequests' => [],
        'activeChatExists' => false,
    ]))->name('dashboard');
});

// ─── Correo interno (admin, sop, teacher, tutor) ──────────────────────────────

Route::middleware(['auth', 'slug:mail.access'])->group(function () {
    Route::get('/inbox', fn() => Inertia::render('Shared/Inbox', [
        'messages' => [],
    ]))->name('inbox');
});

// ─── API JSON (SlideOvers y búsquedas) ───────────────────────────────────────

Route::prefix('/api')->name('api.')->middleware(['auth'])->group(function () {
    Route::get('/users/search', [SearchController::class, 'users'])->name('users.search');
    Route::get('/groups/search', [SearchController::class, 'groups'])->name('groups.search');
    Route::get('/slugs/search', [SearchController::class, 'slugs'])->name('slugs.search');

    Route::get('/users/{id}', [ApiUsersController::class, 'show'])->name('users.show');
    Route::get('/groups/{id}', [ApiGroupsController::class, 'show'])->name('groups.show');
    Route::get('/roles/{id}', [ApiRolesController::class, 'show'])->name('roles.show');
});
