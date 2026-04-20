<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoStudentMood extends Model
{
    use HasFactory;

    protected $table = 'enso_student_moods';

    protected $fillable = [
        'student_id',
        'mood',
        'date',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}