<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoUserGame extends Model
{
    protected $table = 'enso_users_games';

    // Sin autoincrement - clave compuesta
    public $incrementing = false;
    public $timestamps = false;

    protected $primaryKey = null; // Clave compuesta

    protected $fillable = [
        'game_id',
        'student_id',
        'num_errors',
        'duration',
        'played_at',
    ];

    protected $casts = [
        'played_at' => 'datetime',
    ];

    // game_id -> enso_collections_games.id
    public function collectionGame(): BelongsTo
    {
        return $this->belongsTo(EnsoCollectionGame::class, 'game_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}
