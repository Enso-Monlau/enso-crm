<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\AzureAuthController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// 
Route::get('/', function () {
    return inertia('Home');
});

Route::get('/demo', function () {
    return Inertia::render('Home', ['name' => 'Alizon']);
});


Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login']);
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register']);

    // Rutas para autenticación con Microsoft
    Route::get('/auth/azure/redirect', [AzureAuthController::class, 'redirect'])->name('azure.redirect');
    Route::get('/auth/azure/callback', [AzureAuthController::class, 'callback'])->name('azure.callback');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
    Route::get('/dashboard', [AuthController::class, 'index'])->name('dashboard');
        Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/', fn() => inertia('Admin/Index'))->name('admin.index');
    });
});