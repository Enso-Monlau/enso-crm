<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EnsoGameSession extends Model
{
    protected $table = 'enso_games_sessions';

    public $timestamps = false;

    protected $fillable = [
        'collection_game_id',
        'student_id',
        'data',
        'played_at',
        'is_valid',
    ];

    protected $casts = [
        'data'      => 'array',
        'played_at' => 'datetime',
        'is_valid'  => 'boolean',
    ];

    public function collectionGame(): BelongsTo
    {
        return $this->belongsTo(EnsoCollectionGame::class, 'collection_game_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }
}
