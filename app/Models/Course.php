<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Course extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'courses';

    protected $fillable = [
        'name',
        'description',
        'training_area_id',
        'center_id',
        'code',
        'study_type',
    ];

    public $timestamps = true;

    public function trainingArea(): BelongsTo
    {
        return $this->belongsTo(TrainingArea::class, 'training_area_id');
    }

    public function center(): BelongsTo
    {
        return $this->belongsTo(Center::class, 'center_id');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'users_courses')
            ->using(UserCourse::class)
            ->withPivot(['id', 'academic_course', 'role_id', 'year_level', 'is_withdrawn'])
            ->withTimestamps();
    }

    public function collections(): BelongsToMany
    {
        return $this->belongsToMany(EnsoCollection::class, 'enso_course_collections', 'course_id', 'collection_id');
    }

}
