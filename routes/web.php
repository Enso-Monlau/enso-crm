<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

//
Route::get('/', function () {
    return inertia('Login');
});

//Route::get('/demo', function () {
//    return Inertia::render('Home', ['name' => 'Alizon']);
//});

// Solo en local, no exponer en producción
if (app()->environment('local')) {
    Route::get('/prueba-juegos', fn() => inertia('Games/PruebaJuegos'))->name('prueba.juegos');

}
