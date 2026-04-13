<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/** Rutas públicas */
Route::get('/login', function () { return inertia('Auth/Login'); })->name('login');

Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect'])
    ->name('microsoft.redirect');

Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback'])
    ->name('microsoft.callback');

Route::get('/home', function () { return inertia('Home'); })->name('home');

Route::get('/dashboard', function () {
    return inertia('Dashboard', [
        'auth' => [
            'user' => session('microsoft_user'),
        ],
    ]);

})->name('dashboard');

/** Rutas privadas */
// Route::middleware('auth')->group(function() {
//     Route::get('/home', function () { return inertia('Home'); })->name('home');
// });
