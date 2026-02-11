<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Province extends Model
{
    protected $table = 'provinces';

    protected $fillable = [
        'name',
        'country_id',
    ];

    public $timestamps = true;

    public function country(){
        return $this->belongsTo(Country::class, 'country_id', 'id');
    }

    public function cities(){
        return $this->hasMany(City::class, 'province_id', 'id');
    }
}
