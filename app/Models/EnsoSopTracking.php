<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoSopTracking extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'enso_sop_tracking';

    protected $fillable = [
        'student_id',
        'tracking_date',
        'notes',
    ];

    protected $casts = [
        'tracking_date' => 'datetime',
    ];

    public $timestamps = true;

    public function ensoUser(): BelongsTo{
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

}
