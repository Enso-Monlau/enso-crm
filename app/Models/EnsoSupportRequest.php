<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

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

    // Relación correcta para eager loading: usa subquery en vez de limit(1)
    public function latestMessage(): HasOne
    {
        return $this->hasOne(EnsoChatMessage::class, 'support_request_id')
            ->latestOfMany('sent_at');
    }
}
