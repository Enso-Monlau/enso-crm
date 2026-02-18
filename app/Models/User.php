<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'password',
        'status',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];
    public $timestamps = true;

    //relations
    public function userData(): HasOne
    {
        return $this->hasOne(UserData::class, 'user_id');
    }

    public function emails(): HasMany
    {
        return $this->hasMany(Email::class, 'user_id');
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'users_roles', 'user_id', 'role_id')
            ->withTimestamps();
    }


    public function courses()
    {
        return $this->belongsToMany(Course::class, 'users_courses')
            ->using(UserCourse::class)
            ->withPivot(['id', 'academic_course', 'year_level', 'is_withdrawn'])
            ->withTimestamps();
    }

    public function ensoFiles(): HasMany{
        return $this->hasMany(EnsoFile::class, 'student_id');
    }

}
