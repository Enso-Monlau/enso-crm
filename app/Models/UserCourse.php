<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
class UserCourse extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'users_courses';

    protected $fillable = [
        'academic_course',
        'user_id',
        'course_id',
        'role_id',
        'year_level',
        'is_withdrawn',
    ];

    protected $casts = [
        'is_withdrawn' => 'boolean',
        'year_level' => 'integer',
    ];

    public $timestamps = true;
}
