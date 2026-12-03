<?php

namespace App\Services;

use App\Models\EnsoUser;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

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

    /**
     * Pide a n8n (workflow activation-enso) que envíe el correo de activación.
     *
     * El webhook está protegido con Header Auth: sin la cabecera secreta n8n
     * responde 403. Un fallo se registra pero no interrumpe el alta del usuario
     * (el admin puede reenviar la invitación).
     */
    public function sendActivationEmail(EnsoUser $user): bool
    {
        if ($user->source !== 'local') {
            return false;
        }

        $webhook = config('services.n8n.activation_webhook');
        if (! $webhook) {
            Log::warning('N8N_ACTIVATION_WEBHOOK no configurado: no se envía la activación', ['user_id' => $user->id]);

            return false;
        }

        $activationUrl = url("/activate/{$user->activation_token}");

        try {
            $response = Http::timeout(10)
                ->withHeaders(array_filter([
                    config('services.n8n.secret_header') => config('services.n8n.activation_secret'),
                ]))
                ->post($webhook, [
                    'email'          => $user->email,
                    'name'           => $user->fullName(),
                    'activation_url' => $activationUrl,
                ]);
        } catch (\Throwable $e) {
            Log::error('No se pudo contactar con n8n para la activación', ['user_id' => $user->id, 'error' => $e->getMessage()]);

            return false;
        }

        if ($response->failed()) {
            Log::error('n8n rechazó el envío de la activación', ['user_id' => $user->id, 'status' => $response->status()]);

            return false;
        }

        return true;
    }

    public function createActivationFlow(EnsoUser $user): EnsoUser
    {
        $this->generateActivationToken($user);
        $this->sendActivationEmail($user);

        return $user;
    }
}
