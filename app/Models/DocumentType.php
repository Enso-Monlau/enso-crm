<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DocumentType extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'document_types';

    protected $fillable = [
        'name',
        'abbreviation',
    ];

    public $timestamps = true;

    public function userData(): HasMany
    {
        return $this->hasMany(UserData::class, 'document_type_id');
    }
}
