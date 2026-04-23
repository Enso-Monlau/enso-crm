<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoRoleAdGroupAssignation extends Model
{
    protected $table = 'enso_roles_ad_group_assignations';

    protected $fillable = ['role_id', 'ad_group_id'];

    public $timestamps = true;

    public function role(): BelongsTo
    {
        return $this->belongsTo(EnsoRole::class, 'role_id');
    }

    public function adGroup(): BelongsTo
    {
        return $this->belongsTo(AdGroup::class, 'ad_group_id');
    }
}
