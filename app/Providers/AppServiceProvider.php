<?php

namespace App\Providers;

use Carbon\Carbon;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use SocialiteProviders\Manager\SocialiteWasCalled;
use SocialiteProviders\Microsoft\MicrosoftExtendSocialite;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Carbon::setLocale('es');

        $this->configureRateLimiting();

        // Registrar Azure como driver de Socialite
        $this->app['events']->listen(
            SocialiteWasCalled::class,
            MicrosoftExtendSocialite::class
        );

        // Compartir usuario autenticado para TODAS las vistas Inertia
        Inertia::share([
            'auth' => function () {
                $user = Auth::user();

                return [
                    'user' => $user ? [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'role' => $user->role ?? null,
                    ] : null
                ];
            },
        ]);
    }

    /**
     * Límites de intentos en login y activación.
     *
     * El centro sale a Internet por pocas IPs (todo el alumnado comparte NAT),
     * así que el límite estricto va por cuenta + IP y por IP solo hay un tope
     * amplio contra ataques masivos. Un límite solo por IP bloquearía a toda
     * la clase cuando inician sesión a la vez.
     */
    private function configureRateLimiting(): void
    {
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by('login:' . Str::lower((string) $request->input('email')) . '|' . $request->ip()),
            Limit::perMinute(300)->by('login-ip:' . $request->ip()),
        ]);

        RateLimiter::for('activation', fn (Request $request) => [
            Limit::perMinute(10)->by('activation:' . $request->route('token') . '|' . $request->ip()),
            Limit::perMinute(60)->by('activation-ip:' . $request->ip()),
        ]);
    }
}
