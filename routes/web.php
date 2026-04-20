<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use App\Http\Controllers\Admin\GroupsController;
use App\Http\Controllers\Admin\RolesController;
use App\Http\Controllers\Admin\UsersController;
use App\Http\Controllers\Api\GroupsController as ApiGroupsController;
use App\Http\Controllers\Api\RolesController as ApiRolesController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\UsersController as ApiUsersController;
use App\Models\EnsoGame;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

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

    Route::get('/dashboard', fn () => Inertia::render('Dashboard'))->name('dashboard');

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
});

// ─── Admin ────────────────────────────────────────────────────────────────────

Route::prefix('/admin')->name('admin.')->middleware(['auth', 'role:admin', 'slug:dashboard.admin'])->group(function () {

    Route::get('/dashboard', fn () => Inertia::render('Admin/Dashboard', [
        'totalUsers'   => EnsoUser::count(),
        'totalGames'   => EnsoGame::count(),
        'activeAlerts' => 0,
        'systemStatus' => 'OK',
        'logs'         => [],
    ]))->name('dashboard');

    Route::prefix('/users')->name('users.')->middleware('slug:users.manage')->group(function () {
        Route::get('/',        [UsersController::class, 'index'])->name('index');
        Route::get('/create',  [UsersController::class, 'create'])->name('create');
        Route::post('/',       [UsersController::class, 'store'])->name('store');
        Route::put('/{id}',    [UsersController::class, 'update'])->name('update');
        Route::delete('/{id}', [UsersController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('/groups')->name('groups.')->middleware('slug:groups.manage')->group(function () {
        Route::get('/',        [GroupsController::class, 'index'])->name('index');
        Route::get('/create',  [GroupsController::class, 'create'])->name('create');
        Route::post('/',       [GroupsController::class, 'store'])->name('store');
        Route::put('/{id}',    [GroupsController::class, 'update'])->name('update');
        Route::delete('/{id}', [GroupsController::class, 'destroy'])->name('destroy');
    });

    Route::prefix('/roles')->name('roles.')->middleware('slug:roles.manage')->group(function () {
        Route::get('/',     [RolesController::class, 'index'])->name('index');
        Route::put('/{id}', [RolesController::class, 'update'])->name('update');
    });

    Route::prefix('/slugs')->name('slugs.')->middleware('slug:roles.manage')->group(function () {
        Route::post('/',       [RolesController::class, 'storeSlag'])->name('store');
        Route::delete('/{id}', [RolesController::class, 'destroySlug'])->name('destroy');
    });
});

// ─── SOP ──────────────────────────────────────────────────────────────────────

Route::prefix('/sop')->name('sop.')->middleware(['auth', 'role:sop', 'slug:dashboard.sop'])->group(function () {
    Route::get('/dashboard', fn () => Inertia::render('Sop/Dashboard', [
        'riskAlerts' => [],
    ]))->name('dashboard');
});

// ─── Teacher ──────────────────────────────────────────────────────────────────

Route::prefix('/teacher')->name('teacher.')->middleware(['auth', 'role:teacher', 'slug:dashboard.teacher'])->group(function () {
    Route::get('/dashboard', fn () => Inertia::render('Teacher/Dashboard', [
        'todayStudents' => [],
    ]))->name('dashboard');
});

// ─── Student (Alumno) ─────────────────────────────────────────────────────────

Route::prefix('/student')->name('student.')->middleware(['auth', 'role:student', 'slug:dashboard.student'])->group(function () {
    Route::get('/dashboard', fn () => Inertia::render('Alumn/Dashboard', [
        'studentName'   => auth()->user()->name ?? auth()->user()->email,
        'todayMood'     => null,
        'pendingGames'  => [],
        'weekActivity'  => [],
        'monthActivity' => [],
    ]))->name('dashboard');
});

// ─── Family (Tutor legal) ─────────────────────────────────────────────────────

Route::prefix('/family')->name('family.')->middleware(['auth', 'role:tutor', 'slug:dashboard.tutor'])->group(function () {
    Route::get('/dashboard', fn () => Inertia::render('Tutor/Dashboard', [
        'student'          => ['id' => '', 'name' => '', 'group' => '', 'stage' => '', 'relationshipType' => ''],
        'chatRequests'     => [],
        'activeChatExists' => false,
    ]))->name('dashboard');
});

// ─── Ejercicios y Colecciones ─────────────────────────────────────────────────

Route::middleware(['auth'])->group(function () {
    Route::get('/exercises', function () {
        return Inertia::render('Shared/Exercises', [
            'games'      => [],
            'categories' => [],
            'filters'    => [],
        ]);
    })->name('exercises.index');

    Route::get('/collections', function () {
        return Inertia::render('Shared/Collections', [
            'collections' => [],
            'filters'     => [],
        ]);
    })->name('collections.index');

    Route::get('/collections/{id}/edit', function (string $id) {
        return Inertia::render('Shared/CollectionEdit', [
            'collection'     => ['id' => $id, 'title' => '', 'description' => '', 'tags' => [], 'groups' => [], 'games' => []],
            'availableGames' => [],
        ]);
    })->name('collections.edit');

    Route::post('/collections',        fn () => response()->json([], 501))->name('collections.store');
    Route::put('/collections/{id}',    fn () => response()->json([], 501))->name('collections.update');
    Route::delete('/collections/{id}', fn () => response()->json([], 501))->name('collections.destroy');
});

// ─── API JSON (SlideOvers y búsquedas) ───────────────────────────────────────

Route::prefix('/api')->name('api.')->middleware(['auth'])->group(function () {
    Route::get('/users/search',  [SearchController::class, 'users'])->name('users.search');
    Route::get('/groups/search', [SearchController::class, 'groups'])->name('groups.search');
    Route::get('/slugs/search',  [SearchController::class, 'slugs'])->name('slugs.search');

    Route::get('/users/{id}',  [ApiUsersController::class, 'show'])->name('users.show');
    Route::get('/groups/{id}', [ApiGroupsController::class, 'show'])->name('groups.show');
    Route::get('/roles/{id}',  [ApiRolesController::class, 'show'])->name('roles.show');
});
