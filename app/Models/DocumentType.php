<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class DocumentType extends Model
{
    use /*HasFactory,*/ SoftDeletes;
    protected $table = 'document_types';

    protected $fillable = [
        'name',
        'abbreviation',
    ];

    public $timestamps = true;

    // public function userData()
    // {
    //     return $this->hasMany(UserData::class, 'document_type_id', 'id');
    // }
}
