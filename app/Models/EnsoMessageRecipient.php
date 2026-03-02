<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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


    public function recipient(): BelongsTo{
        return $this->belongsTo(EnsoUser::class, 'recipient_id');
    }
    public function message(): BelongsTo{
        return $this->belongsTo(EnsoMessage::class, 'message_id');
    }
    public function recipientType(): BelongsTo{
        return $this->belongsTo(EnsoRecipientType::class, 'recipient_type_id');
    }

}
