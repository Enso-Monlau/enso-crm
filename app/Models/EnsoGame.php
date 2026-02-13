<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoGame extends Model
{
    protected $table = 'enso_games';

    protected $fillable = [
        'game_name',
        'game_description',
        'game_path',
    ];

    public $timestamps = true;

    public function collectionGames()
    {
        return $this->hasMany(EnsoCollectionGame::class, 'game_id');
    }

    public function collections()
    {
        return $this->belongsToMany(
            EnsoCollection::class,
            'enso_collections_game',
            'game_id',
            'collection_id'
        )->using(EnsoCollectionGame::class);
    }
}
