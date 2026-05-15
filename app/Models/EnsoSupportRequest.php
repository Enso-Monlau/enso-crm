<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EnsoSupportRequest extends Model
{
    protected $table = 'enso_support_requests';

    protected $fillable = [
        'student_id',
        'sop_id',
        'requested_by',
        'status',
    ];

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

    public function sop(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'sop_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(EnsoChatMessage::class, 'support_request_id')->orderBy('sent_at');
    }

    public function lastMessage(): HasMany
    {
        return $this->hasMany(EnsoChatMessage::class, 'support_request_id')->latest('sent_at')->limit(1);
    }
}
