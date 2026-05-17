<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoChatMessage extends Model
{
    use SoftDeletes;

    protected $table = 'enso_chat_messages';

    public $timestamps = false;

    protected $fillable = [
        'support_request_id',
        'sender_id',
        'content',
        'sent_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
    ];

    public function supportRequest(): BelongsTo
    {
        return $this->belongsTo(EnsoSupportRequest::class, 'support_request_id');
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'sender_id');
    }
}
