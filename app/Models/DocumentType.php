<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DocumentType extends Model
{
    protected $table = 'document_types';

    protected $fillable = [
        'name',
        'abbreviation',
    ];

    public $timestamps = true;

    public function userData()
    {
        return $this->hasMany(UserData::class, 'document_type_id', 'id');
    }
}
