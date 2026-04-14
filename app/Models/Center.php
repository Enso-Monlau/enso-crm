<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Center extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'centers';

    protected $fillable = [
        'name',
        'address',
        'cif',
        'center_code',
    ];

    public $timestamps = true;

    public function courses(): HasMany{
        return $this->hasMany(Course::class, 'center_id');
    }
}
