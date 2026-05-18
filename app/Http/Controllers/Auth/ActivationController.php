<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class ActivationController extends Controller
{
    public function showForm(string $token)
    {
        $user = EnsoUser::where('activation_token', $token)->first();

        if (!$user || $user->activation_expires_at < now()) {
            return inertia('Auth/Activation/Error');
        }

        return inertia('Auth/Activation/SetPassword', [
            'token' => $token,
            'email' => $user->email,
        ]);
    }

    public function activate(Request $request, string $token)
    {
        $request->validate([
            'password' => 'required|min:8|confirmed',
        ], [
            'password.required' => 'La contraseña es obligatoria.',
            'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
            'password.confirmed' => 'Las contraseñas no coinciden.',
        ]);

        $user = EnsoUser::where('activation_token', $token)->first();

        if (!$user || $user->activation_expires_at < now()) {
            return inertia('Auth/Activation/Error');
        }

        $user->password = Hash::make($request->password);
        $user->activation_token = null;
        $user->activation_expires_at = null;
        $user->status = 'active';
        $user->email_verified_at = now();
        $user->save();

        return redirect('/login')->with('success', 'Tu cuenta ha sido activada.');
    }


}
