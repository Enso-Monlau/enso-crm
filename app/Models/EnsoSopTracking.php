<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoSopTracking extends Model
{
    use HasFactory;

    protected $table = 'enso_sop_tracking';

    protected $fillable = [
        'student_id',
        'tracking_date',
        'notes',
        'file_id',
    ];

    public $timestamps = true;
}
