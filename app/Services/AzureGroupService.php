<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AzureGroupService
{
    private string $tenantId;
    private string $clientId;
    private string $clientSecret;

    public function __construct()
    {
        $this->tenantId     = config('azure.tenant_id');
        $this->clientId     = config('azure.client_id');
        $this->clientSecret = config('azure.client_secret');
    }

    private function getAccessToken(): string
    {
        $response = Http::asForm()->post(
            "https://login.microsoftonline.com/{$this->tenantId}/oauth2/v2.0/token",
            [
                'grant_type'    => 'client_credentials',
                'client_id'     => $this->clientId,
                'client_secret' => $this->clientSecret,
                'scope'         => 'https://graph.microsoft.com/.default',
            ]
        );
        
        return $response->json('access_token');
    }

    public function fetchAllGroups(): array
    {
        $token  = $this->getAccessToken();        
        $groups = [];
        $url    = 'https://graph.microsoft.com/v1.0/groups?$select=id,displayName&$top=999';

        while ($url) {
            $response = Http::withToken($token)->get($url)->json();
            $groups   = array_merge($groups, $response['value'] ?? []);
            $url      = $response['@odata.nextLink'] ?? null;
        }


        return $groups;
    }
}