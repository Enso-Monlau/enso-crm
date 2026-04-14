<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoRoleAssignation extends Model
{
    use HasFactory;
    protected $table = 'enso_roles_assignations';
    protected $fillable = [
        'role_id',
        'enso_user_id',
    ];
    public $timestamps = true;

    public function ensoRole()
    {
        return $this->belongsTo(EnsoRole::class, 'role_id');
    }

    public function ensoUser()
    {
        return $this->belongsTo(EnsoUser::class, 'enso_user_id');
    }
}
