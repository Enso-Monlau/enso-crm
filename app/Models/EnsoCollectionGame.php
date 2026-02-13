<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoCollectionGame extends Model
{
    protected $table = 'enso_collections_games';

    protected $fillable = [
        'collection_id',
        'game_id',
    ];

    public $timestamps = true;
}
