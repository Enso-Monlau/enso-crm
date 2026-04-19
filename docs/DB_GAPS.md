# Gaps en el esquema de base de datos

Este documento recoge los problemas e inconsistencias identificados en el esquema actual al cruzarlo con los requisitos funcionales del CRM ensō. Está dirigido al equipo de back-end para que evalúe si son errores, decisiones pendientes o funcionalidades diferidas.

---

## 1. Asignación de roles a grupos Enso y grupos AD (BLOQUEANTE)

**Problema:**
La tabla `enso_roles_assignations` solo permite asignar un rol a un **usuario individual**. Sin embargo, el requisito establece tres niveles de asignación:

| Nivel | Entidad receptora | Tabla actual | Estado |
|---|---|---|---|
| 1 | Usuario individual (`enso_users`) | `enso_roles_assignations` | ✅ Existe |
| 2 | Grupo Enso (`enso_groups`) | — | ❌ Falta |
| 3 | Grupo de AD (`ad_groups`) | — | ❌ Falta |

La **resolución de rol** al hacer login debe seguir este orden de prioridad (de mayor a menor):
1. Asignación directa al usuario → `enso_roles_assignations`
2. Asignación al grupo Enso al que pertenece → `enso_roles_group_assignations`
3. Asignación al grupo de AD al que pertenece → `enso_roles_ad_group_assignations`

**Tablas faltantes propuestas:**

```sql
-- Nivel 2: Rol → Grupo Enso
CREATE TABLE "enso_roles_group_assignations" (
  "id"            bigserial PRIMARY KEY,
  "role_id"       bigint NOT NULL,
  "enso_group_id" bigint NOT NULL,
  "created_at"    timestamp(0),
  "updated_at"    timestamp(0),
  CONSTRAINT fk_rga_role  FOREIGN KEY ("role_id")       REFERENCES "enso_roles"  ("id"),
  CONSTRAINT fk_rga_group FOREIGN KEY ("enso_group_id") REFERENCES "enso_groups" ("id")
);
CREATE UNIQUE INDEX "idx_rga_role_group"
  ON "enso_roles_group_assignations" ("role_id", "enso_group_id");

-- Nivel 3: Rol → Grupo de AD
CREATE TABLE "enso_roles_ad_group_assignations" (
  "id"          bigserial PRIMARY KEY,
  "role_id"     bigint NOT NULL,
  "ad_group_id" bigint NOT NULL,
  "created_at"  timestamp(0),
  "updated_at"  timestamp(0),
  CONSTRAINT fk_raga_role     FOREIGN KEY ("role_id")     REFERENCES "enso_roles" ("id"),
  CONSTRAINT fk_raga_ad_group FOREIGN KEY ("ad_group_id") REFERENCES "ad_groups"  ("id")
);
CREATE UNIQUE INDEX "idx_raga_role_ad_group"
  ON "enso_roles_ad_group_assignations" ("role_id", "ad_group_id");
```

**Impacto en código:**
El método `EnsoUser::activeRole()` actualmente solo comprueba el nivel 1. Debe expandirse para recorrer los tres niveles en orden una vez existan las tablas. El `GroupsSlideOver` ya tiene la pestaña "Rol" lista para persistir `roleId` en ambas tablas.

---

## 2. Membresía de usuarios en grupos de AD (BLOQUEANTE para sync en login)

**Tabla faltante:** `enso_user_ad_groups`

**Problema:**
Cuando un usuario de Monlau entra por primera vez (OAuth Azure), el sistema debe saber a qué grupos de AD pertenece para poder asignarle el rol correcto y añadirle a los grupos Enso correspondientes. No existe ninguna tabla que persista directamente esta relación.

**Flujo de login que requiere esta tabla:**
```
1. Usuario entra con Microsoft (Azure OAuth)
2. Graph API: GET /me/memberOf → lista de azure_group_id
3. Upsert esos grupos en ad_groups
4. Upsert membresías en enso_user_ad_groups ← esta tabla falta
5. Resolver rol (3 niveles) → ver Gap #1
6. Añadir usuario a enso_groups que incluyan sus ad_groups (via enso_groups_ad)
```

**Tabla propuesta:**

```sql
CREATE TABLE "enso_user_ad_groups" (
  "user_id"     bigint NOT NULL,
  "ad_group_id" bigint NOT NULL,
  "created_at"  timestamp(0),
  "updated_at"  timestamp(0),
  PRIMARY KEY ("user_id", "ad_group_id"),
  CONSTRAINT fk_uag_user     FOREIGN KEY ("user_id")     REFERENCES "enso_users" ("id"),
  CONSTRAINT fk_uag_ad_group FOREIGN KEY ("ad_group_id") REFERENCES "ad_groups"  ("id")
);

CREATE INDEX "idx_uag_user"     ON "enso_user_ad_groups" ("user_id");
CREATE INDEX "idx_uag_ad_group" ON "enso_user_ad_groups" ("ad_group_id");
```

**Impacto:**
- El panel admin (`GET /admin/groups`) puede mostrar los miembros de cada AD group (los que han hecho login)
- `Api\GroupsController@show()` para grupos AD devuelve `members` desde esta tabla
- `MicrosoftAuthController@callback()` la puebla en cada login

---

## 3. Historial de partidas de juego limitado a una por juego (BLOQUEANTE para ficha de alumno)

**Tabla afectada:** `enso_users_games`

**Problema:**
La clave primaria actual impide guardar más de una partida por alumno y juego:

```sql
PRIMARY KEY ("game_id", "student_id")   -- solo 1 partida por par (game, student)
```

El sistema necesita **múltiples partidas** para mostrar evolución en el tiempo.

**Solución propuesta (opción A — añadir columna a la PK):**

```sql
ALTER TABLE "enso_users_games" DROP CONSTRAINT "enso_users_games_pkey";
ALTER TABLE "enso_users_games" ADD COLUMN "id" bigserial PRIMARY KEY;
CREATE INDEX "idx_user_games_student" ON "enso_users_games" ("student_id");
CREATE INDEX "idx_user_games_game"    ON "enso_users_games" ("game_id");
```

**Solución propuesta (opción B — nueva tabla de sesiones):**

```sql
CREATE TABLE "enso_game_sessions" (
  "id"         bigserial PRIMARY KEY,
  "game_id"    bigint NOT NULL,
  "student_id" bigint NOT NULL,
  "num_errors" integer NOT NULL,
  "duration"   integer NOT NULL,
  "played_at"  timestamp(0) NOT NULL DEFAULT now(),
  CONSTRAINT fk_game_sessions_game    FOREIGN KEY ("game_id")    REFERENCES "enso_collections_games" ("id"),
  CONSTRAINT fk_game_sessions_student FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);
CREATE INDEX "idx_game_sessions_student" ON "enso_game_sessions" ("student_id");
CREATE INDEX "idx_game_sessions_played"  ON "enso_game_sessions" ("student_id", "played_at");
```

La opción B es preferible para añadir métricas adicionales por sesión en el futuro.

---

## 4. Asignación de colecciones a grupos (PENDIENTE de decisión)

**Tabla afectada:** `enso_collections_courses`

**Problema:**
Actualmente las colecciones solo se pueden asignar a **cursos académicos** (`enso_collections_courses`). Sin embargo, el requisito funcional establece que también deben poder asignarse a **grupos Enso** directamente.

Esto permite colecciones para grupos no académicos (ej: "Alumnado con seguimiento intensivo", que no corresponde a ningún curso de Alexia).

**Tabla faltante propuesta:**

```sql
CREATE TABLE "enso_collections_groups" (
  "collection_id" bigint NOT NULL,
  "group_id"      bigint NOT NULL,
  "created_at"    timestamp(0),
  "updated_at"    timestamp(0),
  PRIMARY KEY ("collection_id", "group_id"),
  CONSTRAINT fk_cg_collection FOREIGN KEY ("collection_id") REFERENCES "enso_collections" ("id"),
  CONSTRAINT fk_cg_group      FOREIGN KEY ("group_id")      REFERENCES "enso_groups"       ("id")
);
```

**Impacto en el Dashboard del alumno:**
La query de juegos pendientes debe ampliar la búsqueda:
```
Colecciones pendientes para el alumno =
  colecciones asignadas a su curso (enso_collections_courses)
  UNION
  colecciones asignadas a grupos Enso en los que está (enso_collections_groups via enso_users_groups)
  UNION
  colecciones asignadas a grupos Enso que incluyen su grupo AD (enso_collections_groups via enso_groups_ad)
```

---

## 5. Campo `risk` no existe en `enso_users` (PENDIENTE de decisión)

**Problema:**
El front-end usa `risk: 'low' | 'medium' | 'high' | null` en múltiples lugares. Este campo no existe.

**Opciones:**

**A — Campo calculado (sin columna en BD):** Se calcula en el back-end a partir de resultados de juegos. Siempre actualizado, más costoso.

**B — Columna persistida en `enso_users`:**
```sql
ALTER TABLE "enso_users"
  ADD COLUMN "risk_level" varchar(10) CHECK (risk_level IN ('low', 'medium', 'high'));
```

**C — Tabla de métricas separada (recomendada):**
```sql
CREATE TABLE "enso_student_metrics" (
  "student_id"    bigint PRIMARY KEY,
  "risk_level"    varchar(10),
  "last_computed" timestamp(0),
  CONSTRAINT fk_metrics_student FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);
```
Permite añadir más métricas (atención, memoria, etc.) sin alterar `enso_users`. ensō·Insight las calcula en background.

---

## 6. FK en `enso_users_games` apunta a `enso_collections_games` con nombre confuso

**Recomendación:** Renombrar `game_id` → `collection_game_id` para claridad:
```sql
ALTER TABLE "enso_users_games" RENAME COLUMN "game_id" TO "collection_game_id";
```

---

## 7. `enso_collections` usa `timestamps` (plural) en `deleted_at`

```sql
-- Incorrecto (plural no válido en PostgreSQL):
"deleted_at" timestamps(0)

-- Corrección:
ALTER TABLE "enso_collections" ALTER COLUMN "deleted_at" TYPE timestamp(0);
```

---

## 8. `enso_users.source` usa sintaxis CHECK incorrecta para PostgreSQL

```sql
-- Incorrecto (sintaxis JS/SQLite):
CHECK (source == 'local' || source == 'AD')

-- Corrección:
CHECK (source IN ('local', 'AD'))
```

---

## 9. Tabla de estado de ánimo del alumno (PENDIENTE)

**Tabla faltante:** `enso_student_moods`

```sql
CREATE TABLE "enso_student_moods" (
  "id"         bigserial PRIMARY KEY,
  "student_id" bigint NOT NULL,
  "mood"       varchar(10) NOT NULL CHECK (mood IN ('bad', 'regular', 'good', 'great')),
  "date"       date NOT NULL DEFAULT CURRENT_DATE,
  "created_at" timestamp(0),
  CONSTRAINT fk_moods_student FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);
CREATE UNIQUE INDEX "idx_student_mood_date" ON "enso_student_moods" ("student_id", "date");
```

---

## Resumen

| # | Gap | Criticidad | Bloquea |
|---|---|---|---|
| 1 | Asignación de roles a grupos (Enso + AD) | 🔴 Bloqueante | GroupsSlideOver pestaña "Rol", resolución de roles en login |
| 2 | Membresía usuario↔grupo AD (`enso_user_ad_groups`) | 🔴 Bloqueante | Login sync, miembros de AD groups en panel admin |
| 3 | Historial de partidas limitado a 1 | 🔴 Bloqueante | Ficha del alumno, gráficos de evolución |
| 4 | Colecciones asignadas a grupos (`enso_collections_groups`) | 🟠 Funcionalidad | Dashboard alumno (juegos de grupos no académicos) |
| 5 | Campo `risk` no existe | 🟠 Pendiente de decisión | Alertas SOP, lista alumnos |
| 6 | Nombre confuso FK `game_id` en `enso_users_games` | 🟡 Mejora | — |
| 7 | `timestamps` typo en `enso_collections` | 🟡 Error de sintaxis | — |
| 8 | CHECK syntax incorrecta en `enso_users.source` | 🟡 Error de sintaxis | — |
| 9 | Tabla `enso_student_moods` no existe | 🟠 Funcionalidad | Mood del alumno |
