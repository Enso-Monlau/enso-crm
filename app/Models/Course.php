<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Course extends Model
{
    use HasFactory, SoftDeletes;


    protected $fillable = [
        'name',
        'description',
        'training_area_id',
        'center_id',
        'code',
        'study_type',
    ];

    public $timestamps = true;

    public function trainingArea(): BelongsTo{
        return $this->belongsTo(TrainingArea::class, 'training_area_id');
    }

    public function center(): BelongsTo{
        return $this->belongsTo(Center::class, 'center_id');
    }
}
