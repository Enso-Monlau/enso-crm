<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoAdminRequest extends Model
{
    protected $table = 'enso_admin_requests';

    protected $fillable = [
        'sender_id',
        'type',
        'subject',
        'body',
        'status',
    ];

    public function sender(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'sender_id');
    }
}
