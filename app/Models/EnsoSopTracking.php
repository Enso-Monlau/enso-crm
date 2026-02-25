<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoSopTracking extends Model
{
    use HasFactory;

    protected $table = 'enso_sop_tracking';

    protected $fillable = [
        'student_id',
        'tracking_date',
        'notes',
    ];

    public $timestamps = true;

    public function ensoUser(): BelongsTo{
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

}
