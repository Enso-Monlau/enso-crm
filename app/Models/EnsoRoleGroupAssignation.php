<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoRoleGroupAssignation extends Model
{
    protected $table = 'enso_roles_group_assignations';

    protected $fillable = ['role_id', 'enso_group_id'];

    public $timestamps = true;

    public function role(): BelongsTo
    {
        return $this->belongsTo(EnsoRole::class, 'role_id');
    }

    public function ensoGroup(): BelongsTo
    {
        return $this->belongsTo(EnsoGroup::class, 'enso_group_id');
    }
}
