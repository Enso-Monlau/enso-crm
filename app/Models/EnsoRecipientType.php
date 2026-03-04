<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoRecipientType extends Model
{
    use HasFactory;
    protected $table = 'enso_recipient_type'; //hay que cambiar el nombre en la base de datos y poner enso_recipient_types

    protected $fillable = [
        'name'
    ];

    public $timestamps = false;

    public function messageRecipients(){
        return $this->hasMany(EnsoMessageRecipient::class, 'recipient_type_id');
    }
}
