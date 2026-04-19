<?php

use App\Http\Controllers\Admin\GroupsController;
use App\Http\Controllers\Admin\RolesController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Api\GroupsController as ApiGroupsController;
use App\Http\Controllers\Api\RolesController as ApiRolesController;
use App\Http\Controllers\Api\SearchController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return inertia('Home');
});

Route::get('/demo', function () {
    return Inertia::render('Home', ['name' => 'Alizon']);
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
        Route::get('/',     [RolesController::class, 'index'])->name('index');
        Route::put('/{id}', [RolesController::class, 'update'])->name('update');
    });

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
