<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class EnsoFile extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'file_name',
        'file_path',
    ];

    public $timestamps = true;

    public function user(): BelongsTo{
        return $this->belongsTo(User::class, 'student_id');
    }

    public function ensoMessages(): HasMany{
        return $this->hasMany(EnsoMessage::class, 'file_id');
    }

    public function ensoSopTracking(): HasOne{
        return $this->hasOne(EnsoSopTracking::class, 'file_id');
    }
}
