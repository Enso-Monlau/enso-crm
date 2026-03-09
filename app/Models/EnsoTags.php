<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTags extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'color',
    ];
    
    const UPDATED_AT = null;

}
