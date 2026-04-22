<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdGroup extends Model
{
    protected $table = 'ad_groups';
    protected $fillable = [
        'azure_group_id',
        'name',
        'description',
    ];
    public $timestamps = true;

    public function ensoGroups()
    {
        return $this->belongsToMany(EnsoGroup::class, 'enso_groups_ad', 'ad_group_id', 'enso_group_id')
            ->withTimestamps();
    }
}
