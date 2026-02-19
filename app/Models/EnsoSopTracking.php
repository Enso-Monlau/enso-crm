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
        'file_id',
    ];

    public $timestamps = true;

    public function user(): BelongsTo{
        return $this->belongsTo(User::class, 'student_id');
    }

    public function ensoFile(): BelongsTo{
        return $this->belongsTo(EnsoFile::class, 'file_id');
    }
}
