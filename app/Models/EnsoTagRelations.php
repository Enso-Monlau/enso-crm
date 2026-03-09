<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTagRelations extends Model
{
    use HasFactory;

    protected $fillable = [
        'tag_id',
        'table_name',
        'fk_id',
    ];

    public $timestamps = false;
}