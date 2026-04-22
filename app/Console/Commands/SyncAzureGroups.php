<?php

namespace App\Console\Commands;

use App\Services\AzureGroupService;
use App\Models\AdGroup;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class SyncAzureGroups extends Command
{
    protected $signature   = 'enso:sync-azure-groups';
    protected $description = 'Sincroniza los grupos de Azure AD con la tabla ad_groups';

    public function handle(AzureGroupService $service): void
    {
        $this->info('Iniciando sincronización de grupos Azure AD...');

        try {
            $groups = $service->fetchAllGroups();
            dd($groups);
        } catch (\Exception $e) {
            $this->error('Error al conectar con Azure: ' . $e->getMessage());
            Log::error('AzureGroupSync failed', ['error' => $e->getMessage()]);
            return;
        }

        $synced = 0;

        foreach ($groups as $group) {
            AdGroup::updateOrCreate(
                ['azure_group_id' => $group['id']],
                ['name'           => $group['displayName']]
            );
            $synced++;
        }

        $this->info("Sincronizados {$synced} grupos.");
        Log::info("AzureGroupSync completado: {$synced} grupos.");
    }
}