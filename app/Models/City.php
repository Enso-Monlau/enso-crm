<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    protected $table = 'cities';

    protected $fillable = [
        'name',
        'province_id',
    ];

    public $timestamps = true;

    public function province()
    {
        return $this->belongsTo(Province::class, 'province_id', 'id');
    }

    public function userData()
    {
        return $this->hasMany(UserData::class, 'document_type_is', 'id');
    }
}
