<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

class User extends Authenticatable
{
    use HasFactory, Notifiable, SoftDeletes;

    // public $incrementing = false;
    // protected $keyType = 'string';

    // protected static function boot()
    // {
    //     parent::boot();

    //     static::creating(function ($model) {
    //         if (!$model->id) {
    //             $model->id = (string) Str::uuid();
    //         }
    //     });
    // }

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


}
