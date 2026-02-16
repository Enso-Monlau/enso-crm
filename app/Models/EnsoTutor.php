<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTutor extends Model
{
    use HasFactory;

    protected $fillable = [
        'role_id',
        'name',
        'last_name_1',
        'last_name_2',
        'birthdate',
        'dni',
        'address',
        'postal_code',
        'phone_number',
        'email',
    ];

    public $timestamps = true;
}
