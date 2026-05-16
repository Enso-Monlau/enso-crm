<?php

namespace App\Services;

use App\Models\EnsoUser;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;

class ActivationService
{
    public function generateActivationToken(EnsoUser $user): EnsoUser
    {
        if ($user->source !== 'local') {
            return $user;
        }

        do {
            $token = Str::random(64);
        } while (EnsoUser::where('activation_token', $token)->exists());

        $user->activation_token = $token;
        $user->activation_expires_at = now()->addHours(48);
        $user->status = 'pending';

        $user->save();

        return $user;
    }

    public function sendActivationEmail(EnsoUser $user): void
    {
        if ($user->source !== 'local') {
            return;
        }

        $activationUrl = url("/activate/{$user->activation_token}");

        Http::post(config('services.n8n.activation_webhook'), [
            'email' => $user->email,
            'name' => $user->fullName(),
            'activation_url' => $activationUrl,
        ]);
    }

    public function createActivationFlow(EnsoUser $user): EnsoUser
    {
        $this->generateActivationToken($user);
        $this->sendActivationEmail($user);

        return $user;
    }
}
