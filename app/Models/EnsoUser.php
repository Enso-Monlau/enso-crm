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
        return $this->ensoGroups()->where('is_system', false)->first();
    }

    /**
     * Rol activo memorizado por instancia. En una sola petición se consulta
     * muchas veces (middleware role:, slug:, HandleInertiaRequests, controladores)
     * y cada resolución cuesta 2-4 consultas SQL.
     */
    private bool $activeRoleResolved = false;
    private ?EnsoRole $activeRoleCache = null;

    public function activeRole(): ?EnsoRole
    {
        if (! $this->activeRoleResolved) {
            $this->activeRoleCache    = $this->resolveActiveRole();
            $this->activeRoleResolved = true;
        }

        return $this->activeRoleCache;
    }

    /** Olvida el rol memorizado (tras cambiar grupos del usuario en la misma petición). */
    public function forgetActiveRole(): static
    {
        $this->activeRoleResolved = false;
        $this->activeRoleCache    = null;

        return $this;
    }

    private function resolveActiveRole(): ?EnsoRole
    {
        // Level 1: via system group only — regular groups are organisational and do not grant roles
        $groupRole = EnsoRoleGroupAssignation::whereIn(
            'enso_group_id',
            $this->ensoGroups()->where('is_system', true)->pluck('enso_groups.id')
        )->with('role')->first();
        if ($groupRole?->role) {
            return $groupRole->role;
        }

        // Level 2: via AD group
        $adGroupRole = EnsoRoleAdGroupAssignation::whereIn(
            'ad_group_id',
            $this->adGroups()->pluck('ad_groups.id')
        )->with('role')->first();
        if ($adGroupRole?->role) {
            return $adGroupRole->role;
        }

        // Default: student
        return EnsoRole::where('name', 'student')->first();
    }

    /**
     * Returns the source of the user's active role for display purposes.
     * ['type' => 'system_group'|'group'|'ad_group'|'default', 'name' => string]
     */
    public function activeRoleSource(): array
    {
        $systemGroup = $this->ensoGroups()
            ->where('is_system', true)
            ->whereHas('roleAssignation')
            ->first();
        if ($systemGroup) {
            return ['type' => 'system_group', 'name' => $systemGroup->name];
        }

        $adGroupRole = EnsoRoleAdGroupAssignation::whereIn(
            'ad_group_id',
            $this->adGroups()->pluck('ad_groups.id')
        )->with('adGroup')->first();
        if ($adGroupRole) {
            return ['type' => 'ad_group', 'name' => $adGroupRole->adGroup?->name ?? 'Azure AD'];
        }

        return ['type' => 'default', 'name' => 'student'];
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
            ->withPivot('source')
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
        return $this->belongsToMany(EnsoUser::class, 'enso_family_student', 'family_id', 'student_id')
            ->using(EnsoFamilyStudent::class)
            ->withPivot('relationship_type_id')
            ->withTimestamps();
    }

    public function guardians(): BelongsToMany
    {
        return $this->belongsToMany(EnsoUser::class, 'enso_family_student', 'student_id', 'family_id')
            ->using(EnsoFamilyStudent::class)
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
