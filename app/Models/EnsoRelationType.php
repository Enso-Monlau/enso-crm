<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoRelationType extends Model
{
    protected $table = 'enso_relation_types';
    protected $fillable = [
        'type',
    ];
    public $timestamps = false;

    public function relations()
    {
        return $this->hasMany(EnsoTutorStudent::class, 'relationship_type_id');
    }
}
