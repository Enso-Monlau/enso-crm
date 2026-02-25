<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\EnsoUser;

class EnsoFile extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_id',
        'name',
        'path',
        'table_name',
        'fk_id',
        'type',
    ];

    public $timestamps = true;

    public function ensoUser(): BelongsTo{
        return $this->belongsTo(EnsoUser::class, 'owner_id');
    }

}
