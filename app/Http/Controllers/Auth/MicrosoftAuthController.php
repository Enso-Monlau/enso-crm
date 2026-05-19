<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Socialite\Facades\Socialite;
use Illuminate\Support\Facades\Http;

class MicrosoftAuthController extends Controller
{
    public function redirect()
    {
        return Socialite::driver('microsoft')
            ->scopes(['openid', 'profile', 'email', 'User.Read', 'Group.Read.All', 'Calendars.ReadWrite'])
            ->redirect();
    }

    public function callback()
    {
        try {
            $microsoftUser = Socialite::driver('microsoft')->user();
        } catch (\Exception) {
            return redirect()->route('login')
                ->withErrors(['microsoft' => 'Error al autenticar con Microsoft.']);
        }

        $email = $microsoftUser->getEmail();
        $token = $microsoftUser->token;
        $refreshToken = $microsoftUser->refreshToken; // IMPORTANTE
        $microsoftId = $microsoftUser->getId();

        // Step 1: Buscar external_user_id en tabla emails (usuarios Monlau)
        $emailRecord = DB::table('emails')->where('email', $email)->first();
        $externalId  = $emailRecord?->user_id;

        // Step 2: Upsert enso_users (source='ad')
        $user = EnsoUser::updateOrCreate(
            ['email' => $email],
            [
                'source' => 'ad',
                'external_user_id' => $externalId,
                'status' => 'active',
                'microsoft_access_token' => $token,
                'microsoft_refresh_token' => $refreshToken,
                'microsoft_id' => $microsoftId,
            ]
        );
        

        // Si el external_user_id se ha resuelto ahora pero antes era null, actualizar
        if (!$user->external_user_id && $externalId) {
            $user->update(['external_user_id' => $externalId]);
        }

        // Steps 3-6: Microsoft Graph API — grupos del usuario
        $groupResponse = Http::withToken($token)
            ->get('https://graph.microsoft.com/v1.0/me/memberOf?$select=id,displayName');

        if ($groupResponse->successful()) {
            $azureGroups = collect($groupResponse->json('value', []))
                ->filter(fn($g) => isset($g['id']));

            // Step 4: Upsert en ad_groups
            $adGroupIds = $azureGroups->map(function ($group) {
                $adGroup = AdGroup::updateOrCreate(
                    ['azure_group_id' => $group['id']],
                    ['name' => $group['displayName'] ?? $group['id']]
                );
                return $adGroup->id;
            })->values()->toArray();

            // Step 5: Sync membresías enso_user_ad_groups
            $user->adGroups()->sync($adGroupIds);

            // Step 6: Añadir al usuario a los enso_groups vinculados a sus ad_groups
            if (!empty($adGroupIds)) {
                $ensoGroupIds = DB::table('enso_groups_ad')
                    ->whereIn('ad_group_id', $adGroupIds)
                    ->pluck('enso_group_id')
                    ->unique()
                    ->toArray();

                if (!empty($ensoGroupIds)) {
                    $user->ensoGroups()->syncWithoutDetaching($ensoGroupIds);
                }
            }
        }

        // Step 7: Login y redirección por rol
        Auth::login($user);

        return redirect()->to($user->dashboardPath());
    }
}
