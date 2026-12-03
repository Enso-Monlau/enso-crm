<?php

use App\Models\EnsoUser;
use App\Services\ActivationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'services.n8n.activation_webhook' => 'https://n8n.test/webhook/send-activation-email',
        'services.n8n.activation_secret'  => 'secreto-de-prueba',
    ]);
});

function localUser(): EnsoUser
{
    return EnsoUser::create([
        'source' => 'local', 'email' => 'nueva@enso.test', 'name' => 'Nueva', 'status' => 'pending',
    ]);
}

it('envía la activación a n8n con la cabecera secreta', function () {
    Http::fake(['n8n.test/*' => Http::response(['ok' => true])]);

    $user = app(ActivationService::class)->createActivationFlow(localUser());

    Http::assertSent(fn (Request $r) =>
        $r->url() === 'https://n8n.test/webhook/send-activation-email'
        && $r->hasHeader('X-Enso-Webhook-Secret', 'secreto-de-prueba')
        && $r['email'] === 'nueva@enso.test'
        && $r['activation_url'] === url("/activate/{$user->activation_token}")
    );
});

it('no rompe el alta si n8n rechaza la petición, pero lo registra', function () {
    Http::fake(['n8n.test/*' => Http::response('Authorization data is wrong!', 403)]);

    $user = localUser();
    app(ActivationService::class)->generateActivationToken($user);

    expect(app(ActivationService::class)->sendActivationEmail($user))->toBeFalse();
});

it('no llama a n8n para usuarios de Microsoft', function () {
    Http::fake();
    $user = EnsoUser::create(['source' => 'ad', 'email' => 'ad@enso.test', 'status' => 'active']);

    expect(app(ActivationService::class)->sendActivationEmail($user))->toBeFalse();
    Http::assertNothingSent();
});
