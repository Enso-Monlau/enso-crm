<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TrainingArea extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'training_areas';

    protected $fillable = [
        'name',
        'description',
    ];

    public $timestamps = true;

    public function courses(): HasMany{
        return $this->hasMany(Course::class, 'training_area_id');
    }
}
