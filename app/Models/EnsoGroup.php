<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class EnsoGroup extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'enso_groups';

    protected $fillable = [
        'name',
        'description',
        'teacher_id',
    ];

    public $timestamps = true;

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'teacher_id');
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
