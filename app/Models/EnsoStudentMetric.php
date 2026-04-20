<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoStudentMetric extends Model
{
    protected $table = 'enso_student_metrics';
    protected $primaryKey = 'student_id';
    public $incrementing = false;

    protected $fillable = [
        'student_id',
        'risk_level',
        'last_computed'
    ];

    public $timestamps = false;

    public function student()
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}