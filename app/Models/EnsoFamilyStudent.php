<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class EnsoFamilyStudent extends Pivot
{
    protected $table = 'enso_family_student';

    protected $fillable = [
        'family_id',
        'student_id',
        'relationship_type_id',
    ];

    public $timestamps = true;

    public function relationType()
    {
        return $this->belongsTo(EnsoRelationType::class, 'relationship_type_id');
    }
}
