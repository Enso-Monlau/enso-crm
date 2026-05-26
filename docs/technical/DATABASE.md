# DATABASE — ensō CRM

Esquema completo de la base de datos. Motor: **PostgreSQL 16**.

---

## Modelo de datos dual

ensō gestiona dos familias de usuarios:

| Familia | Tablas | Fuente | Autenticación |
|---|---|---|---|
| **Monlau** | `users`, `users_data` | Sincronización con Alexia ERP | Microsoft OAuth (Azure AD) |
| **Enso** | `enso_users` | CRUD propio o link a Monlau | Email/password local o AD |

`enso_users.source = 'ad'` → usuario Monlau vinculado via `external_user_id`.  
`enso_users.source = 'local'` → usuario externo creado manualmente por el admin.

---

## Tablas principales

### `enso_users`
Tabla central. Un registro por persona activa en el CRM.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `external_user_id` | BIGINT nullable | FK a `users.id` (Monlau) |
| `source` | ENUM `'local'` \| `'ad'` | |
| `email` | TEXT nullable UNIQUE partial | Unique solo donde `deleted_at IS NULL` |
| `password` | VARCHAR nullable | Solo source='local' |
| `name` | VARCHAR(50) nullable | |
| `last_name_1` | VARCHAR(50) nullable | |
| `last_name_2` | VARCHAR(50) nullable | |
| `phone_number` | TEXT nullable | |
| `birthdate` | DATE nullable | Requerida para flujos con menores |
| `activation_token` | VARCHAR nullable UNIQUE | TTL 48h |
| `activation_expires_at` | TIMESTAMP nullable | |
| `status` | VARCHAR default `'pending'` | `pending` \| `active` \| `inactive` |
| `email_verified_at` | TIMESTAMP nullable | |
| `created_at`, `updated_at` | TIMESTAMP | |
| `deleted_at` | TIMESTAMP nullable | Soft delete |

**Métodos relevantes en el modelo:**
- `resolvedBirthdate()` — AD users: prioriza `users_data.birthdate`, fallback a `enso_users.birthdate`
- `isMinor()` → `?bool` — `null` si no hay fecha, `true/false` según edad
- `activeRole()` → resolución en 2 niveles + fallback (ver ROLES_PERMISSIONS.md)
- `fullName()` — concatena nombre + apellidos

---

### `enso_roles`

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `name` | VARCHAR(50) UNIQUE |
| `description` | VARCHAR nullable |

Roles fijos: `admin`, `sop`, `teacher`, `student`, `family`.

**Tablas de asignación de rol:**

| Tabla | Relación |
|---|---|
| `enso_roles_assignations` | rol ← usuario directo |
| `enso_roles_group_assignations` | rol ← grupo Enso |
| `enso_roles_ad_group_assignations` | rol ← grupo AD |

---

### `enso_slugs` y `enso_slugs_roles`
Permisos granulares. Un slug = una capacidad.

| Slug | Descripción |
|---|---|
| `dashboard.admin` | Acceso al dashboard de admin |
| `dashboard.sop` | Acceso al dashboard de SOP |
| `dashboard.teacher` | Acceso al dashboard de teacher |
| `dashboard.student` | Acceso al dashboard de alumno |
| `dashboard.family` | Acceso al dashboard de familiar |
| `users.manage` | CRUD de usuarios y grupos (admin) |
| `roles.manage` | Gestión de roles y slugs (admin) |
| `students.view` | Ver alumnos y sus informes |
| `support.manage` | Gestión de casos SOP (trackings, chat) |
| `chat.access` | Acceso al chat de orientación |
| `exercises.manage` | CRUD de ejercicios/juegos |
| `exercises.view` | Solo lectura de ejercicios |
| `exercises.play` | Jugar ejercicios (alumno) |
| `collections.manage` | CRUD de colecciones |
| `collections.view` | Solo lectura de colecciones |
| `mood.set` | Registrar estado de ánimo |
| `support.request` | Solicitar apoyo al SOP |
| `children.view` | Ver datos del hijo (familiar) |
| `support.approve` | Aprobar solicitudes del hijo (familiar) |

---

### `enso_groups`
Grupos manuales creados en el CRM (no importados de AD).

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `name` | VARCHAR(100) |
| `description` | VARCHAR nullable |
| `created_at`, `updated_at` | TIMESTAMP |
| `deleted_at` | TIMESTAMP nullable |

**Tablas pivot relacionadas:**

| Tabla | Relación |
|---|---|
| `enso_users_groups` | usuarios ↔ grupos Enso |
| `enso_group_teachers` | grupos ↔ profesores responsables |
| `enso_groups_ad` | grupos Enso ↔ grupos AD |
| `enso_collections_groups` | colecciones ↔ grupos |
| `enso_roles_group_assignations` | roles ↔ grupos Enso |

---

### `ad_groups`
Grupos de Azure AD sincronizados automáticamente al login Monlau.

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `object_id` | VARCHAR UNIQUE — GUID de Azure |
| `name` | VARCHAR UNIQUE |
| `display_name` | VARCHAR |
| `deleted_at` | TIMESTAMP nullable |

---

## Juegos y colecciones

### `enso_games`

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `name` | VARCHAR UNIQUE |
| `description` | TEXT |
| `category_id` | FK → `enso_game_categories` |
| `path` | TEXT — ruta del componente/iframe |
| `slug` | VARCHAR UNIQUE — clave en `registry.tsx` |
| `icon` | VARCHAR nullable |
| `color` | VARCHAR default `'#00519f'` |

### `enso_game_categories`

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `name` | VARCHAR UNIQUE |
| `description` | TEXT nullable |

Categorías: `attention`, `memory`, `planning`, `language`, `visuospatial`, `musicals`, `voice`.

### `enso_collections`

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `name` | VARCHAR |
| `description` | TEXT nullable |
| `tags` | JSON nullable |
| `due_date` | TIMESTAMP nullable |
| `deleted_at` | TIMESTAMP nullable |

### `enso_collections_games` (pivot con parámetros)

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `collection_id` | FK → `enso_collections` |
| `game_id` | FK → `enso_games` |
| `risk_rules` | JSON nullable — `[{ level, minTime, maxTime, minErrors, maxErrors }]` |
| `xp` | INTEGER nullable |
| UNIQUE | `(collection_id, game_id)` |

### `enso_games_sessions`
Una sesión = una partida completada por un alumno.

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `collection_game_id` | FK → `enso_collections_games` |
| `student_id` | FK → `enso_users` |
| `data` | JSON — `{ numErrors, duration, detail[] }` |
| `is_valid` | BOOLEAN default `true` |
| `played_at` | TIMESTAMP |

### `enso_users_collections` (pivot)
Colecciones asignadas directamente a alumnos.

### `enso_game_metrics`
Métricas cognitivas calculadas por la IA tras cada sesión.

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `session_id` | FK → `enso_games_sessions` CASCADE |
| `student_id` | FK → `enso_users` CASCADE |
| `cognitive_area` | VARCHAR |
| `metric_key` | VARCHAR |
| `metric_value` | FLOAT |
| `confidence` | FLOAT nullable |

---

## Chat y apoyo psicológico

### `enso_support_requests`
Una conversación SOP ↔ alumno.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `student_id` | FK → `enso_users` | |
| `sop_id` | FK → `enso_users` nullable | Se asigna al aprobar |
| `requested_by` | VARCHAR(10) | `'student'` \| `'sop'` \| `'family'` |
| `status` | VARCHAR default `'pending_family'` | Ver estados ↓ |

**Estados del chat:**

```
pending_family → approved → closed
               → rejected
```

- `pending_family`: alumno o familiar solicitó, espera aprobación del familiar legal
- `approved`: chat activo
- `rejected`: familiar rechazó
- `closed`: SOP cerró la conversación

### `enso_chat_messages`

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `support_request_id` | FK → `enso_support_requests` CASCADE |
| `sender_id` | FK → `enso_users` |
| `content` | TEXT |
| `sent_at` | TIMESTAMP |
| `deleted_at` | TIMESTAMP nullable |

---

## Citas y calendario

### `enso_appointments`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `title` | VARCHAR(50) | |
| `observations` | TEXT nullable | Notas internas del SOP |
| `start_time` | TIMESTAMP | |
| `end_time` | TIMESTAMP | |
| `is_online` | BOOLEAN default `false` | |
| `location` | VARCHAR nullable | Solo si `is_online = false` |
| `meeting_link` | VARCHAR nullable | Solo si `is_online = true` |
| `student_id` | FK → `enso_users` nullable | |
| `sop_id` | FK → `enso_users` nullable | Asignado al confirmar |
| `status` | VARCHAR default `'approved'` | Ver estados ↓ |

**Estados de la cita:**

```
pending_family → approved
               → rejected

pending_sop    → approved  (via SOP confirm)
               → rejected  (via SOP rejectRequest)
```

- `pending_family`: SOP creó cita con alumno menor que tiene familiar → espera aprobación del familiar
- `pending_sop`: alumno o familiar solicitó cita → espera que SOP confirme hueco
- `approved`: cita confirmada
- `rejected`: rechazada

### `enso_appt_user` (pivot asistentes)

| Columna | Tipo |
|---|---|
| `appointment_id` | FK → `enso_appointments` |
| `user_id` | FK → `enso_users` |

---

## Seguimiento SOP

### `enso_sop_tracking`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `student_id` | FK → `enso_users` | |
| `author_id` | FK → `enso_users` nullable | SOP o Teacher que redactó |
| `tracking_date` | TIMESTAMP | |
| `notes` | TEXT nullable | |
| `is_private` | BOOLEAN default `true` | `true` = solo SOP; `false` = también teacher |
| `deleted_at` | TIMESTAMP nullable | |

### `enso_files`
Adjuntos genéricos (PDFs de trackings, etc.).

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `owner_id` | FK → `enso_users` |
| `name` | VARCHAR |
| `path` | TEXT |
| `table_name` | VARCHAR(100) — p.ej. `enso_sop_tracking` |
| `fk_id` | BIGINT — ID del registro relacionado |
| `type` | VARCHAR(50) — extensión |
| `deleted_at` | TIMESTAMP nullable |

---

## Derivaciones (Referrals)

### `enso_sop_referrals`
Teacher deriva un alumno al equipo SOP.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `teacher_id` | FK → `enso_users` | Quien deriva |
| `student_id` | FK → `enso_users` | Alumno derivado |
| `type` | VARCHAR(15) | `'chat'` \| `'appointment'` \| `'general'` |
| `urgency` | VARCHAR(10) | `'normal'` \| `'high'` |
| `reason` | TEXT | Motivo de la derivación |
| `status` | VARCHAR(15) default `'pending'` | `'pending'` \| `'resolved'` \| `'dismissed'` |

---

## Solicitudes al administrador

### `enso_admin_requests`
SOP o teacher solicita algo a administración.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | BIGSERIAL PK | |
| `sender_id` | FK → `enso_users` | |
| `type` | VARCHAR(30) | `'suggestion'` \| `'create_user'` \| `'modify_role'` \| `'other'` |
| `subject` | VARCHAR(200) | |
| `body` | TEXT | |
| `status` | VARCHAR default `'pending'` | `'pending'` \| `'resolved'` \| `'dismissed'` |

---

## Indicadores y estado del alumno

### `enso_student_metrics`

| Columna | Tipo |
|---|---|
| `student_id` | FK → `enso_users` PK |
| `risk_level` | VARCHAR(10): `'low'` \| `'medium'` \| `'high'` |
| `last_computed` | TIMESTAMP |

### `enso_student_moods`
Registro diario del estado de ánimo.

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `student_id` | FK → `enso_users` |
| `mood` | VARCHAR(10): `'bad'` \| `'regular'` \| `'good'` \| `'great'` |
| `date` | DATE |

### `enso_insights`
Análisis cognitivos generados por ensō·Insight (IA).

| Columna | Tipo |
|---|---|
| `id` | BIGSERIAL PK |
| `student_id` | FK → `enso_users` CASCADE |
| `session_id` | FK → `enso_games_sessions` nullable SET NULL |
| `source` | VARCHAR default `'ai'` |
| `type` | VARCHAR default `'cognitive'` |
| `content` | TEXT |
| `confidence` | FLOAT nullable |

---

## Relaciones tutor-alumno

### `enso_tutor_student`

| Columna | Tipo |
|---|---|
| `student_id` | FK → `enso_users` PK parte |
| `tutor_id` | FK → `enso_users` PK parte |
| `relationship_type_id` | FK → `enso_relation_types` |

### `enso_relation_types`
Tipos de relación: padre, madre, tutor legal, etc.

---

## Tablas de referencia Monlau

Tablas heredadas del sistema Monlau/Alexia, solo lectura:

| Tabla | Contenido |
|---|---|
| `users` | Usuarios Monlau (profesores, alumnos, PAS) |
| `users_data` | Datos personales extendidos (birthdate, DNI, etc.) |
| `centers` | Centros educativos |
| `courses` | Cursos académicos |
| `training_areas` | Áreas formativas |
| `cities`, `provinces`, `countries` | Geografía |
| `document_types` | Tipos de documento de identidad |

---

## Notas de integridad

- **Email único parcial**: `UNIQUE(email) WHERE deleted_at IS NULL` — permite reutilizar emails de usuarios eliminados.
- **Soft deletes**: `enso_users`, `enso_groups`, `enso_collections`, `enso_sop_tracking`, `enso_files`, `enso_chat_messages`, `ad_groups`.
- **Birthdate AD**: para usuarios AD, `resolvedBirthdate()` prioriza `users_data.birthdate` (fuente autoritativa Monlau) sobre `enso_users.birthdate`.
- **is_valid en sesiones**: el SOP puede marcar sesiones como no válidas (sesiones de prueba, interrupciones). Solo las válidas cuentan para métricas.
