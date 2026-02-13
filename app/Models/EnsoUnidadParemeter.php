<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoUnidadParemeter extends Model
{
    protected $table = 'enso_unidades_parameters';

    protected $fillable = [
        'unidad_name',
    ];

    public $timestamps = false;

    public function collectionGameParameters()
    {
        return $this->hasMany(EnsoCollectionGameParameter::class, 'unidad_id');
    }
}
