<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoGameMetric extends Model
{
    use SoftDeletes;
    
    protected $table = 'enso_game_metrics';

    protected $fillable = [
        'session_id',
        'student_id',
        'cognitive_area',
        'metric_key',
        'metric_value',
        'confidence',
    ];

    public function session()
    {
        return $this->belongsTo(EnsoGameSession::class, 'session_id');
    }

    public function student()
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}
