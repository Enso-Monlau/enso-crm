<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\EnsoRole;

class EnsoUser extends Authenticatable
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

    protected $hidden = [
        'password',
    ];
    protected $casts = [
        'birthdate' => 'date',
        'password' => 'hashed',
    ];
    public function isAzureUser(): bool
    {
        return $this->source === 'ad';
    }

    public function activeRole(): ?EnsoRole
    {
        // Level 1: direct assignation (highest priority)
        $assignation = $this->ensoRoleAssignations()->with('ensoRole')->first();
        if ($assignation) {
            return $assignation->ensoRole;
        }

        // Level 2: via enso group → pending enso_roles_group_assignations (DB_GAPS #2)
        // Level 3: via AD group → pending enso_roles_ad_group_assignations (DB_GAPS #2)

        return null;
    }

    public function dashboardPath(): string
    {
        return match($this->activeRole()?->name) {
            'admin'   => '/admin/dashboard',
            'sop'     => '/sop/dashboard',
            'teacher' => '/teacher/dashboard',
            'student' => '/student/dashboard',
            'tutor'   => '/family/dashboard',
            default   => '/dashboard',
        };
    }

    public function adGroups(): BelongsToMany
    {
        return $this->belongsToMany(AdGroup::class, 'enso_user_ad_groups', 'user_id', 'ad_group_id')
            ->withTimestamps();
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
        return $this->hasMany(EnsoGameSession::class, 'user_id');
    }

    public function apptUser(): HasMany
    {
        return $this->hasMany(EnsoAppointment::class, 'user_id');
    }
}
