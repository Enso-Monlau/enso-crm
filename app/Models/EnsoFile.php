<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\EnsoUser;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoFile extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'enso_files';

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
