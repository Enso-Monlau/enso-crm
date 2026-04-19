<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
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
        'course_id',
        'tags',
        'due_date',
    ];

    protected $casts = [
        'due_date' => 'datetime',
    ];

    // Colección puede pertenecer a un curso principal
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    // Cursos asignados a esta colección (tabale pivot enso_collection_courses)
    public function courses(): BelongsToMany
    {
        return $this->belongsToMany(
            Course::class,
            'enso_collection_courses',
            'collection_id',
            'course_id'
        );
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
        )->withPivot(['id', 'min_errors', 'max_errors', 'min_time', 'max_time'])
        ->withTimestamps();
    }
}
