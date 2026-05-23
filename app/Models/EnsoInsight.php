<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoInsight extends Model
{
    use SoftDeletes;

    protected $table = 'enso_insights';

    protected $fillable = [
        'student_id',
        'session_id',
        'source',
        'type',
        'content',
        'confidence',
        'session_ids',
        'is_outdated',
    ];

    protected $casts = [
        'session_ids' => 'array',
        'is_outdated' => 'boolean',
    ];

    public function student()
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

    public function gameSession()
    {
        return $this->belongsTo(EnsoGameSession::class, 'session_id');
    }

}
