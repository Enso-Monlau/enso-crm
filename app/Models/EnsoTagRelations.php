<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoTagRelations extends Model
{
    use HasFactory;
    protected $table = 'enso_tag_relations';

    protected $fillable = [
        'tag_id',
        'table_name',
        'fk_id',
    ];

    public $timestamps = false;

    public function tag()
    {
        return $this->belongsTo(EnsoTag::class, 'tag_id');
    }

    public function relatable()
    {
        return $this->morphTo('relatable', 'table_name', 'fk_id');
    }

}
