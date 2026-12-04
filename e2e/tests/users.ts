/**
 * Cuentas de prueba creadas por database/seeders (EnsoUsersSeeder / EnsoDevDataSeeder).
 * Solo existen en la BD efímera del entorno E2E.
 */
export const PASSWORD = 'password';

export const USERS = {
    admin:   { email: 'admin@enso.local',   dashboard: '/admin/dashboard' },
    sop:     { email: 'sop@enso.local',     dashboard: '/sop/dashboard' },
    teacher: { email: 'teacher@enso.local', dashboard: '/teacher/dashboard' },
    student: { email: 'student@enso.local', dashboard: '/student/dashboard' },
    family:  { email: 'tutor@enso.local',   dashboard: '/family/dashboard' },
} as const;

export type Role = keyof typeof USERS;

export const storageState = (role: Role) => `e2e/.auth/${role}.json`;

/**
 * Alumnado del sembrado:
 *  - student@ (Àlex Roca) está en 1r ESO A, grupo de teacher@
 *  - student5@ (Marc López) está en 2n ESO B, grupo de teacher2@ (no de teacher@)
 */
export const STUDENTS = {
    ofTeacher:    { email: 'student@enso.local',  name: 'Àlex Roca' },
    notOfTeacher: { email: 'student5@enso.local', name: 'Marc López' },
};
