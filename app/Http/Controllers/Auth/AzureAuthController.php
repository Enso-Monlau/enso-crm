<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;

class AzureAuthController extends Controller
{
    /**
     * Redirige a Microsoft para autenticación.
     * Pedimos el scope "GroupMember.Read.All" para leer grupos.
     */
    public function redirect()
    {
        return Socialite::driver('azure')
            ->scopes(['openid', 'profile', 'email', 'User.Read', 'GroupMember.Read.All'])
            ->redirect();
    }

    /**
     * Microsoft devuelve al usuario aquí tras autenticarse.
     * Mapeamos grupos de Azure a roles de Spatie.
     */
    public function callback()
    {
        try {
            $azureUser = Socialite::driver('azure')->user();
        } catch (\Exception $e) {
            return redirect()->route('login')
                ->withErrors('Error al autenticarse con Microsoft.');
        }

        $groups = $this->getAzureGroups($azureUser);

        $user = User::updateOrCreate(
            ['azure_id' => $azureUser->getId()],
            [
                'name' => $azureUser->getName(),
                'email' => $azureUser->getEmail(),
                'source' => 'azure',
                'password' => null,
            ]
        );

        $this->syncRolesFromAzureGroups($user, $groups);

        Auth::login($user);

        return redirect()->route('dashboard');
    }

    /**
     * Los grupos vienen en el token si están configurados en Azure Portal:
     * App Registration → Token configuration → Add groups claim → Security groups
     */
    private function getAzureGroups($azureUser)
    {
        $token = $azureUser->accessTokenResponse;
        return $token['groups'] ?? [];
    }

        /**
     * Mapeo de Object IDs de grupos Azure → roles de la app.
     * Configura estos IDs en tu .env o config.
     */

    private function syncRolesFromAzureGroups(User $user, array $groupIds){
        $groupRoleMap = [
            env('AZURE_GROUP_ADMIN') => 'admin',
            env('AZURE_GROUP_STUDENTS') => 'student',
            env('AZURE_GROUP_TEACHERS') => 'teacher',
        ];

        $rolesToAssign = [];
        foreach ($groupIds as $groupId) {
            if (isset($groupRoleMap[$groupId])) {
                $rolesToAssign[] = $groupRoleMap[$groupId];
            }
        }
        if (empty($rolesToAssign)) {
            $rolesToAssign[] = 'student';
        }

        $user->syncRoles($rolesToAssign);
    }
}
