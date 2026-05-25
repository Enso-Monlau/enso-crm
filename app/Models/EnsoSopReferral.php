<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoSopReferral extends Model
{
    protected $table = 'enso_sop_referrals';

    protected $fillable = [
        'teacher_id',
        'student_id',
        'type',
        'urgency',
        'reason',
        'status',
        'sender_role',
    ];

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'teacher_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}
