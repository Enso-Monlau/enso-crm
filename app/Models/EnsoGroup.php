<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoGroup extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'enso_groups';

    protected $fillable = [
        'name',
        'description',
        'year',
        'is_system',
        'type',
    ];

    protected $casts = [
        'is_system' => 'boolean',
    ];

    public function scopeSystem($query)
    {
        return $query->where('is_system', true);
    }

    public function scopeNotSystem($query)
    {
        return $query->where('is_system', false);
    }

    public $timestamps = true;

    public function teachers(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_group_teachers', 'group_id', 'teacher_id')
            ->withTimestamps();
    }

    public function roleAssignation(): HasOne
    {
        return $this->hasOne(EnsoRoleGroupAssignation::class, 'enso_group_id');
    }

    public function ensoUsers(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_users_groups', 'group_id', 'user_id')
            ->withTimestamps();
    }

    public function adGroups(): BelongsToMany
    {
        return $this->belongsToMany(AdGroup::class, 'enso_groups_ad', 'enso_group_id', 'ad_group_id')
            ->withTimestamps();
    }

    public function collections(): BelongsToMany
    {
        return $this->belongsToMany(EnsoCollection::class, 'enso_collections_groups', 'group_id', 'collection_id')
        ->withTimestamps();
    }

}
