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
        'join_url',
        'student_id',
        'sop_id',
        'status',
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

    public function student()
    {
        return $this->belongsTo(EnsoUser::class, 'student_id');
    }

    public function sop()
    {
        return $this->belongsTo(EnsoUser::class, 'sop_id');
    }
}
