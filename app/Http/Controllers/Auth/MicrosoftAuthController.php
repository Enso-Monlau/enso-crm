<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Http;

class MicrosoftAuthController extends Controller
{
    public function redirect()
    {
        return Socialite::driver('microsoft')
            ->scopes(['openid', 'profile', 'email', 'User.Read'])
            ->redirect();
    }

    public function callback()
    {
        try {
            $microsoftUser = Socialite::driver('microsoft')->user();
            $token = $microsoftUser->token;
        } catch (\Exception $e) {
            return redirect()->route('login')
                ->withErrors(['microsoft' => 'Error al autenticar con Microsoft']);
        }

        // Obtener tenant_id desde el token
        // $tenantId = $microsoftUser->user['tid'] ?? null;

        // // Tu tenant permitido
        // $allowedTenant = config('services.microsoft.tenant_id');

        // if ($tenantId !== $allowedTenant) {
        //     return redirect()->route('login')
        //         ->withErrors(['microsoft' => 'No tienes permiso para acceder (tenant inválido).']);
        // }

        // Si solo validas tenant, puedes guardar algo en sesión
        $response = Http::withToken($token)
            ->get('https://graph.microsoft.com/v1.0/me?$select=department,jobTitle');
            // ->get('https://graph.microsoft.com/v1.0/me?$select=department,jobTitle,companyName,employeeType,employeeId,onPremisesSamAccountName,onPremisesExtensionAttributes');

        $data = $response->json();

        $department = $data['department'] ?? null;
        $jobTitle = $data['jobTitle'] ?? null;



        session([
            'microsoft_user' => [
                'name' => $microsoftUser->getName(),
                'email' => $microsoftUser->getEmail(),
                'id' => $microsoftUser->getId(),
                'department' => $department,
                'job_title' => $jobTitle,
            ]
        ]);

        return redirect()->route('dashboard');
    }
}