<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoSlug extends Model
{
    use HasFactory;
    protected $fillable = [
        'slug',
        'description',
    ];

    protected $timesamps = true;
}
