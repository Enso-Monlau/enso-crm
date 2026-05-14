<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EnsoGameSession;
use App\Models\EnsoUser;
use Illuminate\Support\Facades\Auth;

class GameSessionsController extends Controller
{
    public function toggleValidity(string $sessionId)
    {
        /** @var EnsoUser|null $user */
        $user = Auth::user();
        $role = $user instanceof EnsoUser ? $user->activeRole()?->name : null;
        if (!\in_array($role, ['admin', 'sop'], true)) {
            abort(403);
        }

        $session = EnsoGameSession::findOrFail($sessionId);
        $session->update(['is_valid' => !$session->is_valid]);

        return redirect()->back();
    }
}
