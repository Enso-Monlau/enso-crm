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

    public function attendees()
    {
        return $this->belongsToMany(
            EnsoUser::class,
            'enso_appt_user',
            'appt_id',
            'user_id'
        );
    }
}
