<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoSlug extends Model
{
    use HasFactory;
    protected $table = 'enso_slugs';

    protected $fillable = [
        'slug',
        'description',
    ];

    protected $timestamps = true;
    public function ensoRoles()
    {
        return $this->belongsToMany(EnsoRole::class, 'enso_slugs_roles', 'slug_id', 'role_id')
            ->withTimestamps();
    }
}
