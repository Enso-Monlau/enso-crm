<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\EnsoFile;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoSopTracking extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'enso_sop_tracking';

    protected $fillable = [
        'student_id',
        'author_id',
        'tracking_date',
        'notes',
        'is_private',
    ];

    protected $casts = [
        'tracking_date' => 'datetime',
        'is_private'    => 'boolean',
    ];

    public $timestamps = true;

    public function ensoUser(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'author_id');
    }

    public function files(): HasMany
    {
        return $this->hasMany(EnsoFile::class, 'fk_id')
            ->where('table_name', 'enso_sop_tracking')
            ->whereNull('deleted_at');
    }
}
