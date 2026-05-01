<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EnsoGameCategory extends Model
{
    protected $table = 'enso_game_categories';

    protected $fillable = [
        'name',
        'description',
    ];

    public $timestamps = false;

    public function games()
    {
        return $this->hasMany(EnsoGame::class, 'category_id');
    }
}
