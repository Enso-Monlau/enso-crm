<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EnsoCollectionGame extends Model
{
    protected $table = 'enso_collections_games';

    protected $fillable = [
        'collection_id',
        'game_id',
        'risk_rules',
        'xp',
    ];

    protected $casts = [
        'risk_rules' => 'array',
    ];

    public function collection(): BelongsTo
    {
        return $this->belongsTo(EnsoCollection::class, 'collection_id');
    }

    public function game(): BelongsTo
    {
        return $this->belongsTo(EnsoGame::class, 'game_id');
    }

    // Sesiones de juego de estudiantes para este juego en colección
    public function userGames(): HasMany
    {
        return $this->hasMany(EnsoGameSession::class, 'collection_game_id');
    }
}
