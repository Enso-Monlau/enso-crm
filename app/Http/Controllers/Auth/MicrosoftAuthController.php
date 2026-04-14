<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Http;

class MicrosoftAuthController extends Controller
{
    /**
     * Redirige a Microsoft (Azure AD / Entra ID)
     */
    public function redirect()
    {
        return Socialite::driver('microsoft')
            ->scopes(['openid', 'profile', 'email', 'User.Read'])
            ->redirect();
    }

    /**
     * Callback de Microsoft
     */
    public function callback()
    {
        try {
            $microsoftUser = Socialite::driver('microsoft')->user();
        } catch (\Exception $e) {
            return redirect()->route('login')
                ->withErrors(['microsoft' => 'Error al autenticar con Microsoft']);
        }

        $token = $microsoftUser->token;

        // Llamada a Microsoft Graph para datos extra
        $response = Http::withToken($token)
            ->get('https://graph.microsoft.com/v1.0/me?$select=department,jobTitle');

        $data = $response->json();

        $department = $data['department'] ?? null;
        $jobTitle = $data['jobTitle'] ?? null;

        // Auto-provisioning del usuario en tabla enso_users
        $user = EnsoUser::where('email', $microsoftUser->getEmail())->first();

        if (!$user) {
            $user = EnsoUser::create([
                'source' => 'azure',
                'email' => $microsoftUser->getEmail(),
                'role_id' => 1,
            ]);

            // $user->assignRole('estudiante');
        }

        // Iniciar sesión
        Auth::login($user, remember: true);

        return redirect()->route('home');
    }
}
