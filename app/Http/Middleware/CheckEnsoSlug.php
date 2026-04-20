<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckEnsoSlug
{
    public function handle(Request $request, Closure $next, string ...$slugs): Response
    {
        $role = $request->user()?->activeRole();

        if (!$role) {
            abort(403);
        }

        $roleSlugs = $role->ensoSlugs()->pluck('slug')->map('strtolower')->toArray();

        foreach ($slugs as $required) {
            if (in_array(strtolower($required), $roleSlugs)) {
                return $next($request);
            }
        }

        abort(403);
    }
}
