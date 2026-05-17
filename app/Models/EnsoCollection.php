<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoCollection extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'enso_collections';

    protected $fillable = [
        'name',
        'description',
        'due_date',
        'tags',
    ];

    public $timestamps = true;
    protected $casts = [
        'due_date' => 'datetime',
        'tags'     => 'array',
    ];

    // Grupos asignados a esta colección (tabla pivot enso_collections_groups)
    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(
            EnsoGroup::class,
            'enso_collections_groups',
            'collection_id',
            'group_id'
        )
            ->withPivot('id')
            ->withTimestamps();
    }

    // Juegos dentro de esta colección (con parámetros)
    public function collectionGames(): HasMany
    {
        return $this->hasMany(EnsoCollectionGame::class, 'collection_id');
    }

    // Many-to-many directo con juegos
    public function games(): BelongsToMany
    {
        return $this->belongsToMany(
            EnsoGame::class,
            'enso_collections_games',
            'collection_id',
            'game_id'
        )->withPivot(['id', 'risk_rules', 'xp'])
            ->withTimestamps();
    }

    public function tags()
    {
        return $this->hasMany(EnsoTagRelations::class, 'fk_id', 'id')
            ->where('table_name', 'collections');
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_users_collections', 'collection_id', 'user_id')
            ->withTimestamps();
    }
}
