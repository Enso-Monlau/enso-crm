# Gaps críticos en base de datos

Gaps bloqueantes identificados al cruzar el esquema actual con los requisitos funcionales. Dirigido al equipo de back-end.

---

## 1. Columnas faltantes en `enso_groups`

**Problema:** El controlador valida y recibe estos campos pero no los puede persistir porque las columnas no existen.

| Campo | Tipo | Notas |
|---|---|---|
| `stage` | varchar(10) nullable | Valores: `eso`, `fp`, `brand` |
| `year` | smallint nullable | Año/curso |
| `teacher_id` | bigint nullable | FK → `enso_users.id` |

```sql
ALTER TABLE "enso_groups"
  ADD COLUMN "stage"    varchar(10) CHECK (stage IN ('eso', 'fp', 'brand')),
  ADD COLUMN "year"     smallint,
  ADD COLUMN "teacher_id" bigint REFERENCES "enso_users" ("id");
```

---

## 2. Asignación de roles a grupos (niveles 2 y 3)

**Problema:** `enso_roles_assignations` solo permite asignar rol a un usuario individual. Se necesitan dos niveles más:

| Nivel | Entidad | Tabla | Estado |
|---|---|---|---|
| 1 | Usuario individual | `enso_roles_assignations` | ✅ Existe |
| 2 | Grupo Enso | `enso_roles_group_assignations` | ❌ Falta |
| 3 | Grupo de AD | `enso_roles_ad_group_assignations` | ❌ Falta |

**Por qué no basta con el nivel 1:**
- **Level 2 (Enso):** Se podría asignar individualmente, pero si entra un nuevo alumno al grupo ya tendría rol heredado sin intervención manual.
- **Level 3 (AD) — motivo real:** Cuando un usuario de Monlau hace login por primera vez con Microsoft, el sistema no puede asignarle un rol manualmente porque nadie sabe cuándo va a entrar. Sin esta tabla, cada nuevo usuario Azure necesitaría configuración manual posterior al primer login, rompiendo la automatización del SSO.

**Resolución de rol activo** (orden de prioridad, de mayor a menor):
1. Asignación directa al usuario
2. Asignación al grupo Enso al que pertenece
3. Asignación al grupo de AD al que pertenece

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

## 3. Membresía usuario ↔ grupo AD

**Problema:** No hay tabla que persista a qué grupos de AD pertenece cada usuario. Sin ella el flujo de login con Azure no puede resolver el rol ni sincronizar grupos.

**Flujo de login bloqueado:**
```
1. Usuario entra con Microsoft (OAuth)
2. Graph API devuelve sus azure_group_id
3. Upsert en ad_groups
4. Upsert membresías en enso_user_ad_groups  ← tabla faltante
5. Resolver rol (3 niveles) → ver Gap #2
6. Añadir usuario a enso_groups vinculados a sus ad_groups
```

```sql
CREATE TABLE "enso_user_ad_groups" (
  "user_id"     bigint NOT NULL REFERENCES "enso_users" ("id"),
  "ad_group_id" bigint NOT NULL REFERENCES "ad_groups"  ("id"),
  "created_at"  timestamp(0),
  "updated_at"  timestamp(0),
  PRIMARY KEY ("user_id", "ad_group_id")
);
```

---

## 4. Historial de partidas limitado a una por juego

**Problema:** La PK actual `(game_id, student_id)` impide guardar más de una partida por alumno y juego. Sin historial no se pueden mostrar gráficos de evolución en la ficha del alumno.

```sql
ALTER TABLE "enso_users_games" DROP CONSTRAINT "enso_users_games_pkey";
ALTER TABLE "enso_users_games" ADD COLUMN "id" bigserial PRIMARY KEY;
CREATE INDEX "idx_user_games_student" ON "enso_users_games" ("student_id");
CREATE INDEX "idx_user_games_game"    ON "enso_users_games" ("game_id");
```

---

## Resumen

| # | Gap | Bloquea |
|---|---|---|
| 1 | Columnas `stage`, `year`, `tutor_id` en `enso_groups` | Creación y edición de grupos |
| 2 | Tablas de asignación de roles a grupos (niveles 2 y 3) | Asignación de rol por grupo, resolución en login |
| 3 | Tabla `enso_user_ad_groups` | Login con Azure, sync de grupos AD |
| 4 | Historial de partidas limitado a 1 | Ficha del alumno, gráficos de evolución |
