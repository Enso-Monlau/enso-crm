<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Database\Eloquent\SoftDeletes;
class UserCourse extends Pivot
{
    use HasFactory, SoftDeletes;
    protected $table = 'users_courses';

    public $incrementing = true;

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
