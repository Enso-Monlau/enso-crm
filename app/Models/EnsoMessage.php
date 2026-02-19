<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    public function sender(): BelongsTo{
        return $this->belongsTo(User::class, 'sender_id');
    }

    public function ensoFile(): BelongsTo{
        return $this->belongsTo(EnsoFile::class, 'file_id');
    }
}
