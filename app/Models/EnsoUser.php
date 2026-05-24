<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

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
        'birthdate',
        'activation_token',
        'activation_expires_at',
        'status',
        'email_verified_at'
    ];

    public $timestamps = true;

    protected $hidden = ['password'];

    protected $casts = [
        'birthdate' => 'date',
        'password'  => 'hashed',
    ];

    // ─── Helpers ──────────────────────────────────────────────────────────────

    public function fullName(): string
    {
        return trim("{$this->name} {$this->last_name_1} {$this->last_name_2}") ?: ($this->email ?? '');
    }

    public function isAzureUser(): bool
    {
        return $this->source === 'ad';
    }

    /**
     * Resuelve la fecha de nacimiento según el origen del usuario:
     * - AD con users_data: usa la fecha del sistema legado Monlau (fuente autoritativa, no editable)
     * - AD sin users_data: usa enso_users.birthdate (el usuario puede informarla desde el perfil)
     * - local: usa enso_users.birthdate
     */
    public function resolvedBirthdate(): ?\Illuminate\Support\Carbon
    {
        if ($this->source === 'ad') {
            return $this->user?->userData?->birthdate ?? $this->birthdate;
        }

        return $this->birthdate;
    }

    /**
     * Indica si la fecha de nacimiento puede editarse desde el perfil de ensō.
     * AD con birthdate en users_data → false (gestionada por el sistema institucional).
     */
    public function birthdateEditable(): bool
    {
        if ($this->source === 'ad') {
            return !$this->user?->userData?->birthdate;
        }

        return true;
    }

    /**
     * Devuelve true si el alumno es menor de 18 años, false si es mayor,
     * o null si no se puede determinar (birthdate no informado).
     */
    public function isMinor(): ?bool
    {
        $birthdate = $this->resolvedBirthdate();

        if (!$birthdate) {
            return null;
        }

        return now()->diffInYears($birthdate) < 18;
    }

    public function primaryGroup(): ?EnsoGroup
    {
        return $this->ensoGroups()->first();
    }

    public function activeRole(): ?EnsoRole
    {
        // Level 1: direct assignation (highest priority)
        $assignation = $this->ensoRoleAssignations()->with('role')->first();
        if ($assignation?->role) {
            return $assignation->role;
        }

        // Level 2: via enso group
        $groupRole = EnsoRoleGroupAssignation::whereIn(
            'enso_group_id',
            $this->ensoGroups()->pluck('enso_groups.id')
        )->with('role')->first();
        if ($groupRole?->role) {
            return $groupRole->role;
        }

        // Level 3: via AD group
        $adGroupRole = EnsoRoleAdGroupAssignation::whereIn(
            'ad_group_id',
            $this->adGroups()->pluck('ad_groups.id')
        )->with('role')->first();
        if ($adGroupRole?->role) {
            return $adGroupRole->role;
        }

        // Default: student (covers first-time SSO users with no explicit assignment)
        return EnsoRole::where('name', 'student')->first();
    }

    public function dashboardPath(): string
    {
        return match($this->activeRole()?->name) {
            'admin'   => '/admin/dashboard',
            'sop'     => '/sop/dashboard',
            'teacher' => '/teacher/dashboard',
            'student' => '/student/dashboard',
            'family'  => '/family/dashboard',
            default   => '/login',
        };
    }

    // ─── Relaciones ───────────────────────────────────────────────────────────

    public function activeRoleAssignation(): HasOne
    {
        return $this->hasOne(EnsoRoleAssignation::class, 'enso_user_id');
    }

    public function ensoRoleAssignations(): HasMany
    {
        return $this->hasMany(EnsoRoleAssignation::class, 'enso_user_id');
    }

    public function adGroups(): BelongsToMany
    {
        return $this->belongsToMany(AdGroup::class, 'enso_user_ad_groups', 'user_id', 'ad_group_id')
            ->withTimestamps();
    }

    public function ensoGroups(): BelongsToMany
    {
        return $this->belongsToMany(EnsoGroup::class, 'enso_users_groups', 'user_id', 'group_id')
            ->withTimestamps();
    }

    public function managedGroups(): BelongsToMany
    {
        return $this->belongsToMany(EnsoGroup::class, 'enso_group_teachers', 'teacher_id', 'group_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'external_user_id');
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

    public function ensoSopTracking(): HasMany
    {
        return $this->hasMany(EnsoSopTracking::class, 'student_id');
    }

    public function studentMoods(): HasMany
    {
        return $this->hasMany(EnsoStudentMood::class, 'student_id');
    }

    public function todayMood(): HasOne
    {
        return $this->hasOne(EnsoStudentMood::class, 'student_id')
            ->whereDate('date', today());
    }

    public function ensoFiles(): HasMany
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

    public function individualCollections(): BelongsToMany
    {
        return $this->belongsToMany(EnsoCollection::class, 'enso_users_collections', 'user_id', 'collection_id')
            ->withTimestamps();
    }

    public function studentMetric(): HasOne
    {
        return $this->hasOne(EnsoStudentMetric::class, 'student_id');
    }

    public function supportRequests(): HasMany
    {
        return $this->hasMany(EnsoSupportRequest::class, 'student_id');
    }

    public function activeSupportRequest(): HasOne
    {
        return $this->hasOne(EnsoSupportRequest::class, 'student_id')
            ->whereNotIn('status', ['rejected', 'closed'])
            ->latest();
    }
}
