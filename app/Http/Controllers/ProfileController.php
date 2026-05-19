<?php

namespace App\Http\Controllers;

use App\Models\EnsoUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function show()
    {
        $user = EnsoUser::with('user.userData')->findOrFail(Auth::id());

        $legacyData     = null;
        $legacyBirthdate = null;

        if ($user->external_user_id) {
            $ud = $user->user?->userData;
            if ($ud) {
                $legacyBirthdate = $ud->birthdate;
                $legacyData = [
                    'name'         => $ud->name,
                    'last_name_1'  => $ud->last_name_1,
                    'last_name_2'  => $ud->last_name_2,
                    'birthdate'    => $ud->birthdate?->format('d/m/Y'),
                    'dni'          => $ud->dni,
                    'address'      => $ud->address,
                    'postal_code'  => $ud->postal_code,
                    'phone_number' => $ud->phone_number,
                ];
            }
        }

        // Editable cuando: (a) usuario local, o (b) AD sin birthdate en el sistema institucional
        $birthdateEditable = $user->birthdateEditable();

        return Inertia::render('Profile', [
            'profile' => [
                'id'               => $user->id,
                'name'             => $user->name ?? '',
                'last_name_1'      => $user->last_name_1 ?? '',
                'last_name_2'      => $user->last_name_2 ?? '',
                'email'            => $user->email,
                'phone_number'     => $user->phone_number ?? '',
                'birthdate'        => $user->resolvedBirthdate()?->format('Y-m-d'),
                'birthdateEditable'=> $birthdateEditable,
                'source'           => $user->source,
                'status'           => $user->status,
                'role'             => $user->activeRole()?->name ?? '—',
            ],
            'legacyData' => $legacyData,
        ]);
    }

    public function update(Request $request)
    {
        $user = EnsoUser::with('user.userData')->findOrFail(Auth::id());

        $data = $request->validate([
            'name'         => 'required|string|max:50',
            'last_name_1'  => 'nullable|string|max:50',
            'last_name_2'  => 'nullable|string|max:50',
            'phone_number' => 'nullable|string|max:30',
            'birthdate'    => 'nullable|date|before:today',
        ]);

        // Sólo persistir birthdate si el usuario tiene permiso de editarla
        if (!$user->birthdateEditable()) {
            unset($data['birthdate']);
        }

        $user->update($data);

        if ($user->source === 'local' && $request->filled('password')) {
            $request->validate([
                'current_password' => 'required|current_password',
                'password'         => 'required|string|min:8|confirmed',
            ]);
            $user->update(['password' => $request->password]);

            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')
                ->with('status', 'Contraseña actualizada correctamente. Por favor, inicia sesión de nuevo.');
        }

        return back()->with('success', 'Perfil actualizado correctamente.');
    }
}
