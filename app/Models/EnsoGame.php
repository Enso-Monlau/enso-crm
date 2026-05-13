<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class EnsoGame extends Model
{
    protected $table = 'enso_games';

    protected $fillable = [
        'name',
        'description',
        'category_id',
        'path',
        'slug',
        'icon',
        'color',
    ];

    // Un juego puede estar en muchas colecciones (pivot)
    public function collectionGames(): HasMany
    {
        return $this->hasMany(EnsoCollectionGame::class, 'game_id');
    }

    // Relación many-to-many con colecciones a través del pivot
    public function collections(): BelongsToMany
    {
        return $this->belongsToMany(
            EnsoCollection::class,
            'enso_collections_games',
            'game_id',
            'collection_id'
        )->withPivot(['min_errors', 'max_errors', 'min_time', 'max_time'])
            ->withTimestamps();
    }

    public function tags()
    {
        return $this->hasMany(EnsoTagRelations::class, 'fk_id', 'id')
            ->where('table_name', 'games');
    }

    public function category()
    {
        return $this->belongsTo(EnsoGameCategory::class, 'category_id');
    }
}
