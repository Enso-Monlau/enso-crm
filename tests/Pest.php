<?php

use App\Models\EnsoUser;
use Illuminate\Support\Facades\DB;

/*
|--------------------------------------------------------------------------
| Test Case
|--------------------------------------------------------------------------
|
| The closure you provide to your test functions is always bound to a specific PHPUnit test
| case class. By default, that class is "PHPUnit\Framework\TestCase". Of course, you may
| need to change it using the "pest()" function to bind a different classes or traits.
|
*/

pest()->extend(Tests\TestCase::class)
 // ->use(Illuminate\Foundation\Testing\RefreshDatabase::class)
    ->in('Feature');

/*
|--------------------------------------------------------------------------
| Expectations
|--------------------------------------------------------------------------
|
| When you're writing tests, you often need to check that values meet certain conditions. The
| "expect()" function gives you access to a set of "expectations" methods that you can use
| to assert different things. Of course, you may extend the Expectation API at any time.
|
*/

expect()->extend('toBeOne', function () {
    return $this->toBe(1);
});

/*
|--------------------------------------------------------------------------
| Functions
|--------------------------------------------------------------------------
|
| While Pest is very powerful out-of-the-box, you may have some testing code specific to your
| project that you don't want to repeat in every file. Here you can also expose helpers as
| global functions to help you to reduce the number of lines of code in your test files.
|
*/

function something()
{
    // ..
}

/*
|--------------------------------------------------------------------------
| Helpers de ensō (roles, usuarios y permisos)
|--------------------------------------------------------------------------
*/


/** Crea (o reutiliza) el rol y su grupo de sistema, y devuelve el id del rol. */
function ensoRole(string $name): int
{
    $roleId = DB::table('enso_roles')->where('name', $name)->value('id')
        ?? DB::table('enso_roles')->insertGetId([
            'name' => $name, 'created_at' => now(), 'updated_at' => now(),
        ]);

    $groupExists = DB::table('enso_roles_group_assignations')->where('role_id', $roleId)->exists();

    if (! $groupExists) {
        $groupId = DB::table('enso_groups')->insertGetId([
            'name' => "Sistema {$name}", 'is_system' => true,
            'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('enso_roles_group_assignations')->insert([
            'enso_group_id' => $groupId, 'role_id' => $roleId,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    return $roleId;
}

function ensoUserWithRole(string $role): EnsoUser
{
    $roleId  = ensoRole($role);
    $groupId = DB::table('enso_roles_group_assignations')->where('role_id', $roleId)->value('enso_group_id');

    $user = EnsoUser::create([
        'source' => 'local',
        'email'  => $role . '-' . uniqid() . '@enso.test',
        'name'   => ucfirst($role),
        'status' => 'active',
    ]);

    DB::table('enso_users_groups')->insert([
        'user_id' => $user->id, 'group_id' => $groupId, 'source' => 'direct',
        'created_at' => now(), 'updated_at' => now(),
    ]);

    return $user;
}

function grantSlugs(string $role, array $slugs): void
{
    $roleId = ensoRole($role);

    foreach ($slugs as $slug) {
        $slugId = DB::table('enso_slugs')->where('slug', $slug)->value('id')
            ?? DB::table('enso_slugs')->insertGetId(['slug' => $slug, 'created_at' => now(), 'updated_at' => now()]);

        DB::table('enso_slugs_roles')->insertOrIgnore([
            'role_id' => $roleId, 'slug_id' => $slugId, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }
}
