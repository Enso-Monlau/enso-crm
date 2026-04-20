<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckEnsoRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $userRole = strtolower($request->user()?->activeRole()?->name ?? '');

        if (! in_array($userRole, array_map('strtolower', $roles))) {
            abort(403);
        }

        return $next($request);
    }
}
