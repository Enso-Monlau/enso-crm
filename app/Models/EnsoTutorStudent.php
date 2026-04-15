<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class EnsoTutorStudent extends Pivot
{
    protected $table = 'enso_tutor_student';

    protected $fillable = [
        'tutor_id',
        'student_id',
        'relationship_type_id',
    ];

    public $timestamps = true;

    public function relationType()
    {
        return $this->belongsTo(EnsoRelationType::class, 'relationship_type_id');
    }
}
