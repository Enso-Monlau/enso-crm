<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoCollection extends Model
{
    protected $table = 'enso_collections';

    protected $fillable = [
        'collection_name',
        'collection_description',
    ];

    public $timestamps = true;

    
}
