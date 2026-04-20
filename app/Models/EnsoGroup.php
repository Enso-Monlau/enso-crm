<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class EnsoGroup extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'enso_groups';
    protected $fillable = [
        'name',
        'description',
    ];
    public $timestamps = true;

    public function ensoUsers()
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_users_groups', 'group_id', 'user_id')
            ->withTimestamps();
    }

    public function adGroups()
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
