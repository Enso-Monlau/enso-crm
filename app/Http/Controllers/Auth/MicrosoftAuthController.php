<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdGroup;
use App\Models\EnsoGroup;
use App\Models\EnsoRoleAdGroupAssignation;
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
            ->scopes(['openid', 'profile', 'email', 'User.Read', 'Group.Read.All'])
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

        // Step 1: Buscar external_user_id en tabla emails (usuarios Monlau)
        $emailRecord = DB::table('emails')->where('email', $email)->first();
        $externalId  = $emailRecord?->user_id;

        // Step 2: Upsert enso_users (source='ad')
        $user = EnsoUser::updateOrCreate(
            ['email' => $email],
            ['source' => 'ad', 'external_user_id' => $externalId, 'status' => 'active']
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

            // Step 6: Sync enso group memberships for AD-linked groups (add new, remove stale)
            $targetEnsoGroupIds = !empty($adGroupIds)
                ? DB::table('enso_groups_ad')
                    ->whereIn('ad_group_id', $adGroupIds)
                    ->pluck('enso_group_id')
                    ->unique()
                    ->toArray()
                : [];

            // Add/refresh memberships the user should have
            foreach ($targetEnsoGroupIds as $groupId) {
                DB::table('enso_users_groups')->updateOrInsert(
                    ['user_id' => $user->id, 'group_id' => $groupId],
                    ['source' => 'ad', 'created_at' => now(), 'updated_at' => now()]
                );
            }

            // Remove stale AD-sourced memberships for groups the user no longer belongs to
            $allAdLinkedGroupIds = DB::table('enso_groups_ad')
                ->pluck('enso_group_id')
                ->unique()
                ->toArray();

            $staleGroupIds = array_values(array_diff($allAdLinkedGroupIds, $targetEnsoGroupIds));
            if (!empty($staleGroupIds)) {
                DB::table('enso_users_groups')
                    ->where('user_id', $user->id)
                    ->whereIn('group_id', $staleGroupIds)
                    ->where('source', 'ad')
                    ->delete();
            }
        }

        // Step 7: Si no tiene rol via grupo sistema o AD, asignar al grupo sistema "Alumnos"
        $hasExplicitRole = $user->ensoGroups()->where('is_system', true)->exists()
            || EnsoRoleAdGroupAssignation::whereIn(
                'ad_group_id',
                $user->adGroups()->pluck('ad_groups.id')
            )->exists();

        if (!$hasExplicitRole) {
            $studentsGroup = EnsoGroup::system()
                ->whereHas('roleAssignation.role', fn ($q) => $q->where('name', 'student'))
                ->first();
            if ($studentsGroup) {
                $studentsGroup->ensoUsers()->syncWithoutDetaching([$user->id]);
            }
        }

        // Step 8: Login y redirección por rol
        Auth::login($user);

        return redirect()->to($user->dashboardPath());
    }
}
