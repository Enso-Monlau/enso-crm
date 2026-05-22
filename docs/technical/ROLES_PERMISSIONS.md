# ROLES Y PERMISOS — ensō CRM

Sistema de control de acceso basado en roles (RBAC) con permisos granulares (slugs).

---

## Los 5 roles del sistema

Los roles son **fijos e inmutables** (no se pueden crear ni eliminar desde la UI).

| Rol | Panel | Descripción |
|---|---|---|
| `admin` | `/admin/dashboard` | Gestión total del sistema |
| `sop` | `/sop/dashboard` | Equipo de orientación psicopedagógica |
| `teacher` | `/teacher/dashboard` | Tutor docente / profesor |
| `student` | `/student/dashboard` | Alumno |
| `tutor` | `/family/dashboard` | Tutor legal (familiar) |

---

## Resolución del rol activo

`EnsoUser::activeRole()` resuelve el rol del usuario con 3 niveles de prioridad:

```
1. Asignación directa      enso_roles_assignations     (usuario ← rol)
2. Vía grupo Enso          enso_roles_group_assignations (grupo Enso ← rol)
3. Vía grupo AD            enso_roles_ad_group_assignations (grupo AD ← rol)
```

Si un usuario tiene asignaciones en varios niveles, prevalece la de mayor prioridad (1 > 2 > 3).

Si el usuario no tiene ningún rol resuelto → acceso denegado (redirect a login).

---

## Slugs (permisos)

Los slugs son capacidades granulares que se asignan a roles. Un rol puede tener múltiples slugs. Se gestionan desde `/admin/roles`.

### Mapa de slugs por rol por defecto

| Slug | admin | sop | teacher | student | tutor |
|---|---|---|---|---|---|
| `dashboard.admin` | ✅ | | | | |
| `dashboard.sop` | | ✅ | | | |
| `dashboard.teacher` | | | ✅ | | |
| `dashboard.student` | | | | ✅ | |
| `dashboard.tutor` | | | | | ✅ |
| `users.manage` | ✅ | | | | |
| `roles.manage` | ✅ | | | | |
| `students.view` | | ✅ | ✅ | | |
| `support.manage` | | ✅ | | | |
| `chat.access` | | ✅ | | ✅ | |
| `exercises.manage` | ✅ | ✅ | | | |
| `exercises.view` | | | ✅ | | |
| `exercises.play` | | | | ✅ | |
| `collections.manage` | ✅ | ✅ | | | |
| `collections.view` | | | ✅ | | |
| `mood.set` | | | | ✅ | |
| `support.request` | | | | ✅ | |
| `children.view` | | | | | ✅ |
| `support.approve` | | | | | ✅ |

---

## Middleware de rutas

```php
// Protege por rol
Route::middleware('role:sop')->...

// Protege por permiso (slug)
Route::middleware('slug:support.manage')->...

// Combinado (lo más habitual)
Route::middleware(['auth', 'role:sop', 'slug:dashboard.sop'])->...
```

`CheckEnsoRole` — verifica que `activeRole()->name === $role`  
`CheckEnsoSlug` — verifica que el rol tiene el slug asignado en `enso_slugs_roles`

---

## Diferencias clave entre roles similares

### SOP vs Teacher
| Capacidad | SOP | Teacher |
|---|---|---|
| Ver alumnos | ✅ Todos los alumnos | ✅ Solo alumnos de sus grupos |
| Crear trackings | ✅ Privados y compartidos | ✅ Solo compartidos |
| Ver trackings privados | ✅ | ❌ |
| Gestionar chat | ✅ `support.manage` | ❌ |
| Gestionar colecciones | ✅ CRUD completo | ❌ Solo lectura |
| Crear citas | ✅ | ❌ |
| Ver informe alumno | ✅ Completo | ✅ Parcial (sin privados, sin validity toggle) |
| Derivar alumno al SOP | ❌ (son ellos) | ✅ `ReferralController` |

### Student vs Tutor
| Capacidad | Student | Tutor |
|---|---|---|
| Jugar juegos | ✅ | ❌ |
| Solicitar chat/cita | ✅ (sujeto a edad/tutor) | ✅ (para su alumno) |
| Aprobar solicitudes | ❌ | ✅ |
| Ver estado de ánimo | ✅ (propio) | ✅ (del alumno) |
| Ver sesiones de juego | ✅ (propias) | ✅ (del alumno) |

---

## Archivos relevantes

| Archivo | Función |
|---|---|
| `app/Http/Middleware/CheckEnsoRole.php` | Middleware `role:X` |
| `app/Http/Middleware/CheckEnsoSlug.php` | Middleware `slug:X` |
| `app/Models/EnsoUser.php` → `activeRole()` | Resolución de rol activo |
| `app/Models/EnsoRole.php` | Modelo de rol |
| `app/Models/EnsoSlug.php` | Modelo de permiso |
| `app/Http/Middleware/HandleInertiaRequests.php` | Props globales (incluye `auth.user`) |
| `routes/web.php` | Aplicación de middleware en rutas |
| `database/seeders/` | Seeders de roles y slugs por defecto |
