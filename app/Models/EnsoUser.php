<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class EnsoUser extends Model
{
    use HasFactory, SoftDeletes;
    protected $table = 'enso_users';
    protected $fillable = [
        'external_user_id',
        'source',
        'email',
        'password',
        'name',
        'last_name_1',
        'last_name_2',
        'phone_number',
        'dni',
    ];

    public $timestamps = true;

    public function fullName(): string
    {
        return trim("{$this->name} {$this->last_name_1}");
    }

    public function activeRole(): ?EnsoRole
    {
        $assignation = $this->ensoRoleAssignations()->with('ensoRole')->latest()->first();
        return $assignation?->ensoRole;
        // TODO: comprobar enso_roles_group_assignations (DB_GAPS #1, nivel 2)
        // TODO: comprobar enso_roles_ad_group_assignations (DB_GAPS #1, nivel 3)
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'external_user_id');
    }

    public function ensoRoleAssignations(): HasMany
    {
        return $this->hasMany(EnsoRoleAssignation::class, 'enso_user_id');
    }

    public function ensoGroups()
    {
        return $this->belongsToMany(EnsoGroup::class, 'enso_users_groups', 'user_id', 'group_id')
            ->withTimestamps();
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_tutor_student', 'tutor_id', 'student_id')
            ->using(EnsoTutorStudent::class)
            ->withPivot('relationship_type_id')
            ->withTimestamps();
    }

    public function tutors(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_tutor_student', 'student_id', 'tutor_id')
            ->using(EnsoTutorStudent::class)
            ->withPivot('relationship_type_id')
            ->withTimestamps();
    }

    public function ensoSopTracking()
    {
        return $this->hasMany(EnsoSopTracking::class, 'student_id');
    }

    public function ensoFiles()
    {
        return $this->hasMany(EnsoFile::class, 'owner_id');
    }

    public function sentMessages(): HasMany
    {
        return $this->hasMany(EnsoMessage::class, 'sender_id');
    }

    public function messageRecipients(): HasMany
    {
        return $this->hasMany(EnsoMessageRecipient::class, 'recipient_id');
    }

    public function userGame(): HasMany
    {
        return $this->hasMany(EnsoUserGame::class, 'user_id');
    }

    public function apptUser(): HasMany
    {
        return $this->hasMany(EnsoAppointment::class, 'user_id');
    }
}
