<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTag extends Model
{
    use HasFactory;
    protected $table = "enso_tags";

    protected $fillable = [
        'name',
        'color',
    ];
    
    const UPDATED_AT = null;

}
