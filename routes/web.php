<?php

use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Invitados (no autenticados)
Route::middleware('guest')->group(function () {

    // Login local
    Route::get('/login', [LoginController::class, 'showLoginForm'])->name('login');
    Route::post('/login', [LoginController::class, 'login'])->name('login.perform');

    // Login con Microsoft
    Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect'])
        ->name('login.microsoft.redirect');

    Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback'])
        ->name('login.microsoft.callback');
});

// Autenticados
Route::middleware('auth')->group(function () {

    Route::get('/', function () {
        return Inertia::render('Dashboard');
    })->name('home');

    Route::post('/logout', [LoginController::class, 'logout'])->name('logout');
});

// ─── Admin ────────────────────────────────────────────────────────────────────

Route::prefix('/admin')->name('admin.')->middleware(['auth', 'role:admin'])->group(function () {

    // Usuarios (rutas de la compañera — mantenidas tal cual)
    Route::prefix('/users')->name('users.')->group(function () {
        Route::get('/',        [UserController::class, 'index'])->name('index');
        Route::get('/create',  [UserController::class, 'create'])->name('create');
        Route::get('/store',   [UserController::class, 'store'])->name('store');
        Route::get('/show',    [UserController::class, 'show'])->name('show');
        Route::get('/edit',    [UserController::class, 'edit'])->name('edit');
        Route::get('/update',  [UserController::class, 'update'])->name('update');
        Route::get('/destroy', [UserController::class, 'destroy'])->name('destroy');
    });

    // Grupos
    Route::prefix('/groups')->name('groups.')->group(function () {
        Route::get('/',        [GroupsController::class, 'index'])->name('index');
        Route::get('/create',  [GroupsController::class, 'create'])->name('create');
        Route::post('/',       [GroupsController::class, 'store'])->name('store');
        Route::put('/{id}',    [GroupsController::class, 'update'])->name('update');
        Route::delete('/{id}', [GroupsController::class, 'destroy'])->name('destroy');
    });

    // Roles
    Route::prefix('/roles')->name('roles.')->group(function () {
        Route::get('/', [RolesController::class, 'index'])->name('index');
    });

});

// ─── Ejercicios y Colecciones (controllers pendientes: Elia/Alizon) ──────────
// Rutas con datos vacíos hasta que los controllers estén implementados.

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

    Route::post('/collections',          fn() => response()->json([], 501))->name('collections.store');
    Route::put('/collections/{id}',      fn() => response()->json([], 501))->name('collections.update');
    Route::delete('/collections/{id}',   fn() => response()->json([], 501))->name('collections.destroy');

});

// ─── API JSON (SlideOvers y búsquedas) ───────────────────────────────────────

Route::prefix('/api')->name('api.')->middleware(['auth'])->group(function () {

    // Búsquedas async
    Route::get('/users/search',  [SearchController::class, 'users'])->name('users.search');
    Route::get('/groups/search', [SearchController::class, 'groups'])->name('groups.search');
    Route::get('/slugs/search',  [SearchController::class, 'slugs'])->name('slugs.search');

    // SlideOvers
    Route::get('/groups/{id}', [ApiGroupsController::class, 'show'])->name('groups.show');
    Route::get('/roles/{id}',  [ApiRolesController::class, 'show'])->name('roles.show');

});
