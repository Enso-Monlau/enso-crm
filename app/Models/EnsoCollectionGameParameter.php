<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoCollectionGameParameter extends Model
{
    protected $table = 'enso_collections_games_parameters';

    protected $fillable = [
        'unidad_id',
        'collection_game_id',
        'minimum',
        'maximum',
    ];

    public $timestamps = true;
}
