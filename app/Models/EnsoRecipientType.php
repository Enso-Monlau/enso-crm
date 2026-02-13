<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoRecipientType extends Model
{
    use HasFactory;

    protected $fillable = [
        'recipient_name'
    ];
}
