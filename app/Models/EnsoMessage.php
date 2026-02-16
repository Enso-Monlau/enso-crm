<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoMessage extends Model
{
    use HasFactory;

    protected $fillable = [
        'sender_id',
        'subject_message',
        'body',
        'file_id',
    ];

    const CREATED_AT = 'date_sent';
    const UPDATED_AT = null;
}
