<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTutorStudent extends Model
{
    use HasFactory;
    protected $table = 'enso_tutors_students';

    protected $primaryKey = ['tutor_id', 'student_id'];
    public $incrementing = false;

    protected $fillable = [
        'tutor_id',
        'student_id',
    ];

    public $timestamps = false;
}
