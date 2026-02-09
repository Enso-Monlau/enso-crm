<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Country extends Model
{
    protected $table = 'countries';

    protected $fillable = [
        'name',
        'iso_code',
    ];

    public $timestamps = true;

    public function provinces()
    {
        return $this->hasMany(Province::class, 'country_id', 'id');
    }
}
