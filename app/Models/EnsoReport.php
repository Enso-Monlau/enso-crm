<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoReport extends Model
{
    protected $table = 'enso_reports';

    protected $fillable = [
        'student_id',
        'generated_by',
        'mode',
        'audience',
        'type',
        'content',
        'pdf_path',
    ];

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

    public function generatedBy(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'generated_by');
    }
}
