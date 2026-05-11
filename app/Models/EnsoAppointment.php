<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EnsoAppointment extends Model
{
    use HasFactory;
    protected $table = 'enso_appointments';
    protected $fillable = [
        'title',
        'observations',
        'start_time',
        'end_time',
        'location',
        'outlook_event_id',
    ];

    //  Relación con los usuarios
    public function attendees()
    {
        /* * Muchos a Muchos
         * como la tabla no sigue el estándar de Laravel
         * se tiene que especificar a pelo aqui :)
         */
        return $this->belongsToMany(
            User::class,          // se relaciona
            'enso_appt_user',     // tabla relacional
            'appt_id',            // clave foránea
            'user_id'             // clave foránea
        );
    }
}
