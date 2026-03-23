<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MicrosoftAuthController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// 
Route::get('/', function () {
    return inertia('Home');
});

Route::get('/demo', function () {
    return Inertia::render('Home', ['name' => 'Alizon']);
});

Route::get('/login', function () {
    return inertia('Login');
})->name('login');

Route::get('/dashboard', function () {
    return inertia('Dashboard', [
        'auth' => [
            'user' => session('microsoft_user'),
        ],
    ]);

})->name('dashboard');



Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect'])
    ->name('microsoft.redirect');

Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback'])
    ->name('microsoft.callback');



// Route::middleware('guest')->group(function () {
//     Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
//     Route::post('/login', [AuthController::class, 'login']);
//     Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
//     Route::post('/register', [AuthController::class, 'register']);

//     // Rutas para autenticación con Microsoft
//     Route::get('/auth/microsoft', [MicrosoftAuthController::class, 'redirect']);
//     Route::get('/auth/microsoft/callback', [MicrosoftAuthController::class, 'callback']);
// });

// Route::middleware('auth')->group(function () {
//     Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
//     Route::get('/dashboard', [AuthController::class, 'index'])->name('dashboard');
//     Route::middleware('role:admin')->prefix('admin')->group(function () {
//         Route::get('/', fn() => inertia('Admin/Index'))->name('admin.index');
//     });
// });