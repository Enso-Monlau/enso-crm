<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoMessage extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'enso_messages';
    protected $fillable = [
        'sender_id',
        'subject_message',
        'body',
    ];

    const CREATED_AT = 'sent_at';
    const UPDATED_AT = null;

    public function sender(): BelongsTo{
        return $this->belongsTo(EnsoUser::class, 'sender_id');
    }

    //message recipient
    public function recipients(): HasMany{
        return $this->hasMany(EnsoMessageRecipient::class, 'message_id');
    }
}
