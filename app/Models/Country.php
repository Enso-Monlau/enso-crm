<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Country extends Model
{
    use HasFactory;
    protected $table = 'countries';

    protected $fillable = [
        'name',
        'iso_code',
    ];

    public $timestamps = true;

    public function provinces(): HasMany
    {
        return $this->hasMany(Province::class, 'country_id');
    }
}
