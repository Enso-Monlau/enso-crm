# Gaps en el esquema de base de datos

Este documento recoge los problemas e inconsistencias identificados en el esquema actual (`init.sql`) al cruzarlo con los requisitos funcionales del CRM ensō. Está dirigido al equipo de back-end para que evalúe si son errores, decisiones pendientes o funcionalidades diferidas.

---

## 1. Asignación de roles a grupos Enso (BLOQUEANTE para front-end)

**Tabla afectada:** `enso_roles_assignations`

**Problema:**
La tabla actual solo permite asignar un rol a un usuario concreto:

```sql
CREATE TABLE "enso_roles_assignations" (
  "id"          bigint PRIMARY KEY,
  "role_id"     bigint NOT NULL,  -- → enso_roles
  "enso_user_id" bigint NOT NULL, -- → enso_users
  ...
);
```

Sin embargo, el requisito funcional establece que los roles también pueden asignarse a **grupos Enso** (asignación indirecta). Todos los miembros del grupo heredarían ese rol.

**Tabla faltante propuesta:**

```sql
CREATE TABLE "enso_roles_group_assignations" (
  "id"            bigint PRIMARY KEY,
  "role_id"       bigint NOT NULL,   -- → enso_roles
  "enso_group_id" bigint NOT NULL,   -- → enso_groups
  "created_at"    timestamp(0),
  "updated_at"    timestamp(0),
  CONSTRAINT fk_roles_group_role
    FOREIGN KEY ("role_id") REFERENCES "enso_roles" ("id"),
  CONSTRAINT fk_roles_group_group
    FOREIGN KEY ("enso_group_id") REFERENCES "enso_groups" ("id")
);

CREATE UNIQUE INDEX "idx_role_group_assignation"
  ON "enso_roles_group_assignations" ("role_id", "enso_group_id");
```

**Impacto en front-end:**
El `GroupsSlideOver` ya tiene una pestaña "role" con el campo `roleId: string` en `GroupSlideOverData`. El endpoint `PUT /api/groups/{id}` no puede persistir ese dato hasta que esta tabla exista.

---

## 2. Historial de partidas de juego limitado a una por juego (BLOQUEANTE para ficha de alumno)

**Tabla afectada:** `enso_users_games`

**Problema:**
La clave primaria actual impide guardar más de una partida por alumno y juego:

```sql
CREATE TABLE "enso_users_games" (
  "game_id"    bigint NOT NULL,
  "student_id" bigint NOT NULL,
  "num_errors" integer NOT NULL,
  "duration"   integer NOT NULL,
  "played_at"  timestamp(0),
  PRIMARY KEY ("game_id", "student_id")   -- ← solo 1 partida por par (game, student)
);
```

El sistema necesita **múltiples partidas** para poder mostrar evolución en el tiempo (gráficos de tendencia, comparativas entre sesiones, etc.), que es una de las funcionalidades core del CRM.

**Solución propuesta (opción A — añadir columna a la PK):**

```sql
-- Cambiar la PK para permitir múltiples partidas
ALTER TABLE "enso_users_games" DROP CONSTRAINT "enso_users_games_pkey";

ALTER TABLE "enso_users_games"
  ADD COLUMN "id" bigserial PRIMARY KEY;

CREATE INDEX "idx_user_games_student" ON "enso_users_games" ("student_id");
CREATE INDEX "idx_user_games_game"    ON "enso_users_games" ("game_id");
```

**Solución propuesta (opción B — nueva tabla de sesiones):**

```sql
CREATE TABLE "enso_game_sessions" (
  "id"         bigserial PRIMARY KEY,
  "game_id"    bigint NOT NULL,   -- → enso_collections_games
  "student_id" bigint NOT NULL,   -- → enso_users
  "num_errors" integer NOT NULL,
  "duration"   integer NOT NULL,
  "played_at"  timestamp(0) NOT NULL DEFAULT now(),
  CONSTRAINT fk_game_sessions_game
    FOREIGN KEY ("game_id") REFERENCES "enso_collections_games" ("id"),
  CONSTRAINT fk_game_sessions_student
    FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);

CREATE INDEX "idx_game_sessions_student" ON "enso_game_sessions" ("student_id");
CREATE INDEX "idx_game_sessions_played"  ON "enso_game_sessions" ("student_id", "played_at");
```

La opción B es preferible porque permite añadir métricas adicionales por sesión en el futuro (payload JSON de resultados detallados, etc.).

**Impacto en front-end:**
La ficha completa del alumno (`Sop/Cases/StudentProfile`, pendiente de implementar) necesita múltiples partidas para mostrar gráficos de evolución por dominio cognitivo.

---

## 3. Campo `risk` no existe en `enso_users` (PENDIENTE de decisión)

**Tabla afectada:** `enso_users`

**Problema:**
El front-end usa `risk: 'low' | 'medium' | 'high' | null` en múltiples lugares (lista de estudiantes SOP, SlideOver de alumno, alertas del dashboard). Este campo no existe en la tabla `enso_users`.

```sql
-- En enso_users actual: no hay campo risk
```

**Opciones:**

**A — Campo calculado (sin columna en BD):**
El nivel de riesgo se calcula en el back-end a partir de los resultados de juegos y se incluye en la respuesta como campo virtual. No se persiste; se recalcula en cada consulta o se cachea en Redis/memoria.
- Ventaja: siempre actualizado, sin sincronización.
- Desventaja: más costoso computacionalmente.

**B — Columna persistida en `enso_users`:**
```sql
ALTER TABLE "enso_users"
  ADD COLUMN "risk_level" varchar(10) CHECK (risk_level IN ('low', 'medium', 'high'));
```
Se actualiza mediante un job en cola cuando se procesan nuevos resultados de juegos.
- Ventaja: consultas rápidas, filtrado directo en SQL.
- Desventaja: puede quedar desactualizado si el job falla.

**C — Tabla de métricas separada:**
```sql
CREATE TABLE "enso_student_metrics" (
  "student_id"    bigint PRIMARY KEY,   -- → enso_users
  "risk_level"    varchar(10),
  "last_computed" timestamp(0),
  CONSTRAINT fk_metrics_student
    FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);
```
Permite añadir más métricas en el futuro (nivel de atención, memoria, etc.) sin alterar `enso_users`.

**Recomendación:** opción C (tabla de métricas), ya que ensō·Insight necesitará persistir más indicadores calculados conforme evolucione el sistema.

**Impacto en front-end:**
Hasta que no exista una fuente de datos para `risk`, el back-end debe incluirlo en las respuestas aunque sea siempre `null`. El front-end ya maneja `null` correctamente en todos los componentes.

---

## 4. FK en `enso_users_games` apunta a `enso_collections_games`, no a `enso_games`

**Tabla afectada:** `enso_users_games`

**Problema:**
La FK actual apunta a `enso_collections_games.id`:

```sql
ALTER TABLE "enso_users_games"
  ADD CONSTRAINT "fk_enso_coll_games_game"
  FOREIGN KEY ("game_id") REFERENCES "enso_collections_games" ("id");
```

Esto es correcto funcionalmente (un alumno juega a un juego dentro del contexto de una colección), pero el nombre de la columna `game_id` y el nombre de la FK son confusos (`fk_enso_coll_games_game` sugiere que apunta a `enso_games`).

**Recomendación:**
Renombrar la columna para mayor claridad:

```sql
-- En enso_users_games: renombrar game_id → collection_game_id
ALTER TABLE "enso_users_games"
  RENAME COLUMN "game_id" TO "collection_game_id";
```

Esto elimina ambigüedad y facilita las queries al saber que el contexto es una colección específica, no el juego base.

**Impacto en front-end:**
El tipo `PendingGame.id` en el Dashboard del alumno y el endpoint `POST /api/games/{collectionGameId}/result` ya asumen que el ID hace referencia a `enso_collections_games.id`. La nomenclatura del back-end debería alinearse con esto.

---

## 5. `enso_collections` usa `timestamps(0)` en `deleted_at` (error de sintaxis)

**Tabla afectada:** `enso_collections`

**Problema:**
Hay un typo en la definición:

```sql
CREATE TABLE "enso_collections" (
  ...
  "deleted_at" timestamps(0)   -- ← "timestamps" en plural no es válido en PostgreSQL
);
```

El tipo correcto es `timestamp(0)` (singular).

**Corrección:**

```sql
ALTER TABLE "enso_collections"
  ALTER COLUMN "deleted_at" TYPE timestamp(0);
```

---

## 6. `enso_users.source` usa sintaxis de CHECK incorrecta para PostgreSQL

**Tabla afectada:** `enso_users`

**Problema:**
La constraint usa `==` y `||`, que son sintaxis de SQLite/JavaScript, no de PostgreSQL:

```sql
"source" varchar(50) NOT NULL CHECK (source == 'local' || source == 'AD')
```

**Corrección:**

```sql
"source" varchar(50) NOT NULL CHECK (source IN ('local', 'AD'))
```

---

## 7. Tabla de estado de ánimo del alumno (PENDIENTE)

**Tabla faltante:** `enso_student_moods`

**Problema:**
El alumno puede registrar su estado de ánimo diario desde el dashboard (`MoodSelector`). El endpoint `POST /student/mood` existe en el back-end pero no hay tabla donde persistir el dato.

**Tabla propuesta:**

```sql
CREATE TABLE "enso_student_moods" (
  "id"         bigserial PRIMARY KEY,
  "student_id" bigint NOT NULL,
  "mood"       varchar(10) NOT NULL CHECK (mood IN ('bad', 'regular', 'good', 'great')),
  "date"       date NOT NULL DEFAULT CURRENT_DATE,
  "created_at" timestamp(0),
  CONSTRAINT fk_moods_student
    FOREIGN KEY ("student_id") REFERENCES "enso_users" ("id")
);

CREATE UNIQUE INDEX "idx_student_mood_date"
  ON "enso_student_moods" ("student_id", "date");
```

El índice único garantiza un solo registro de mood por alumno por día.

**Impacto en front-end:**
`Alumn/Dashboard` envía el mood vía `POST /student/mood { mood }`. `Sop/Cases/Students` y `StudentsSlideOver` muestran el último mood del alumno (actualmente devuelto como `null`).

---

## Resumen

| # | Gap | Criticidad | Tabla afectada |
|---|---|---|---|
| 1 | Asignación de roles a grupos | 🔴 Bloqueante | `enso_roles_assignations` (nueva tabla) |
| 2 | Historial de partidas limitado a 1 | 🔴 Bloqueante | `enso_users_games` |
| 3 | Campo `risk` no existe | 🟠 Pendiente de decisión | `enso_users` |
| 4 | Nombre confuso de FK en `enso_users_games` | 🟡 Mejora | `enso_users_games` |
| 5 | `timestamps` typo en `enso_collections` | 🟡 Error de sintaxis | `enso_collections` |
| 6 | CHECK syntax incorrecta en `enso_users.source` | 🟡 Error de sintaxis | `enso_users` |
| 7 | Tabla `enso_student_moods` no existe | 🟠 Funcionalidad pendiente | Nueva tabla |
