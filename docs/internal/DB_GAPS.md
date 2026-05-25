# Gaps de base de datos — Documento histórico

> **Nota importante**: Este documento recoge los gaps de base de datos identificados **durante el desarrollo** de ensō. Algunos de los problemas aquí listados ya han sido resueltos. El documento se conserva por su valor de referencia histórica y para la memoria técnica del proyecto.
>
> Si necesitas el estado actual del esquema, consulta las migraciones en `database/migrations/` — son la fuente de verdad.

---

## 1. Columna faltante en `enso_groups`

**Estado**: Pendiente

**Problema:** El controlador valida y recibe el campo `teacher_id` (profesor responsable del grupo) pero no puede persistirlo porque la columna no existe en la tabla.

| Campo | Tipo | Notas |
|---|---|---|
| `teacher_id` | bigint nullable | FK → `enso_users.id` |

```sql
ALTER TABLE "enso_groups"
  ADD COLUMN "teacher_id" bigint REFERENCES "enso_users" ("id");
```

**Impacto actual:** La asignación del docente de clase a un grupo (campo `teacherId` en `GroupSlideOverData`) no se persiste.

---

## 2. Asignación de roles a grupos (niveles 2 y 3 del RBAC)

**Estado**: Pendiente

**Problema:** `enso_roles_assignations` solo permite asignar rol a un usuario individual (nivel 1). Los niveles 2 y 3 del sistema de resolución de roles requieren dos tablas adicionales que aún no existen.

| Nivel | Entidad | Tabla | Estado |
|---|---|---|---|
| 1 | Usuario individual | `enso_roles_assignations` | ✅ Operativo |
| 2 | Grupo Enso | `enso_roles_group_assignations` | ❌ Pendiente |
| 3 | Grupo de AD | `enso_roles_ad_group_assignations` | ❌ Pendiente |

**Por qué importa:**
- **Nivel 2**: Permite que todos los miembros de un grupo Enso hereden un rol automáticamente al añadirse al grupo.
- **Nivel 3**: Permite asignar roles automáticamente al hacer login con Microsoft. Sin esta tabla, cada nuevo usuario Azure AD que entre por primera vez requiere configuración manual de rol posterior al login.

**SQL necesario:**

```sql
CREATE TABLE "enso_roles_group_assignations" (
  "id"            bigserial PRIMARY KEY,
  "role_id"       bigint NOT NULL REFERENCES "enso_roles"  ("id"),
  "enso_group_id" bigint NOT NULL REFERENCES "enso_groups" ("id"),
  "created_at"    timestamp(0),
  "updated_at"    timestamp(0),
  UNIQUE ("role_id", "enso_group_id")
);

CREATE TABLE "enso_roles_ad_group_assignations" (
  "id"          bigserial PRIMARY KEY,
  "role_id"     bigint NOT NULL REFERENCES "enso_roles" ("id"),
  "ad_group_id" bigint NOT NULL REFERENCES "ad_groups"  ("id"),
  "created_at"  timestamp(0),
  "updated_at"  timestamp(0),
  UNIQUE ("role_id", "ad_group_id")
);
```

**Impacto en código:** `EnsoUser::activeRole()` debe extenderse para recorrer los 3 niveles una vez existan las tablas.

---

## 3. ~~Membresía usuario ↔ grupo AD~~ — ✅ Resuelto

**Migración:** `0001_01_04_000002_create_enso_user_ad_groups_table.php`

**Flujo de login implementado en `MicrosoftAuthController@callback`:**
```
1. OAuth Microsoft (Socialite) → email, token
2. Upsert enso_users (source='ad', external_user_id vía tabla emails)
3. Graph API GET /me/memberOf → lista azure_group_id
4. Upsert en ad_groups
5. Sync membresías en enso_user_ad_groups  ← resuelto
6. Añadir usuario a enso_groups vinculados a sus ad_groups (via enso_groups_ad)
7. Resolver rol activo (nivel 1 operativo; niveles 2-3 pendientes gap #2)
```

---

## 4. ~~Historial de partidas limitado a una por juego~~ — ✅ Resuelto

**Resolución:** La tabla `enso_games_sessions` tiene `id` bigserial como clave primaria, lo que permite múltiples sesiones por alumno y juego. El historial completo de partidas está disponible y se muestra en el StudentReport.

---

## Resumen actual

| # | Gap | Estado |
|---|---|---|
| 1 | Columna `teacher_id` en `enso_groups` | ❌ Pendiente |
| 2 | Tablas de asignación de roles a grupos (niveles 2 y 3) | ❌ Pendiente |
| 3 | Tabla `enso_user_ad_groups` | ✅ Resuelto |
| 4 | Historial de partidas (PK) | ✅ Resuelto |
