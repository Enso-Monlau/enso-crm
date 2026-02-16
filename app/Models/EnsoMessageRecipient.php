<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoMessageRecipient extends Model
{
    use HasFactory;
    protected $table = 'enso_messages_recipients';

    protected $primaryKey = ['recipient_id', 'message_id', 'recipient_type_id'];
    public $incrementing = false;

    protected $fillable = [
        'recipient_id',
        'message_id',
        'recipient_type_id',
    ];

    public $timestamps = false;

}
