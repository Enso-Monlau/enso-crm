<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoGameSession extends Model
{
    protected $table = 'enso_games_sessions';

    // Sin autoincrement - clave compuesta
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'collection_game_id',
        'student_id',
        'data',
        'is_valid',
        'played_at',
    ];

    protected $casts = [
        'data' => 'array',
        'is_valid' => 'boolean',
        'played_at' => 'datetime',
    ];

    // game_id -> enso_collections_games.id
    public function collectionGame(): BelongsTo
    {
        return $this->belongsTo(EnsoCollectionGame::class, 'collection_game_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}
