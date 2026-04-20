<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EnsoRole extends Model
{
    use HasFactory;

    protected $table = 'enso_roles';

    protected $fillable = ['name', 'description'];

    public $timestamps = true;

    public function ensoUsers(): HasMany
    {
        return $this->hasMany(EnsoRoleAssignation::class, 'role_id');
    }

    public function groupAssignations(): HasMany
    {
        return $this->hasMany(EnsoRoleGroupAssignation::class, 'role_id');
    }

    public function adGroupAssignations(): HasMany
    {
        return $this->hasMany(EnsoRoleAdGroupAssignation::class, 'role_id');
    }

    public function ensoSlugs(): BelongsToMany
    {
        return $this->belongsToMany(EnsoSlug::class, 'enso_slugs_roles', 'role_id', 'slug_id')
            ->withTimestamps();
    }
}
