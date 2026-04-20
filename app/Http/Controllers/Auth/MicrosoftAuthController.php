<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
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

        $email = $microsoftUser->getEmail();
        $token = $microsoftUser->token;

        // Llamada a Microsoft Graph para datos extra
        $response = Http::withToken($token)
            ->get('https://graph.microsoft.com/v1.0/me?$select=department,jobTitle');

        $data = $response->json();

        // $department = $data['department'] ?? null;
        // $jobTitle = $data['jobTitle'] ?? null;

        // Busca si ya existe enso_user
        $user = EnsoUser::where('email', $email)->first();

        // Auto-provisioning del usuario en tabla enso_users si no existe
        if (!$user) {

            // Busca user_external_id en la tabla legacy "users"
            $emailAd = DB::table('emails')->where('email', $email)->first();

            $externalId = $emailAd->user_id ?? null;

            // Si en el futuro el email estuviera hasheado:
            // $externalUser = DB::table('users')->get()->first(function ($u) use ($email) {
            //     return Hash::check($email, $u->email);
            // });

            $user = EnsoUser::create([
                'source' => 'ad',
                'email' => $email,
                'external_user_id' => $externalId,
            ]);

            // Asignar rol obligatorio
            // $user->assignRole('guest');
        }

        // Iniciar sesión
        Auth::login($user);

        return redirect()->route('home');
    }
}
