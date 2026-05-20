<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoInsight extends Model
{
    protected $table = 'enso_insights';

    protected $fillable = [
        'student_id',
        'session_id',
        'source',
        'type',
        'content',
        'confidence',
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
