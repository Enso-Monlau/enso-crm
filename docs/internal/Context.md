# ensō CRM — Contexto técnico y funcional

## 1. Qué es ensō

**ensō** es un CRM interno para el **equipo de orientación (SOP) y psicólogas** de un centro educativo (Monlau). No es un CRM genérico: su propósito central es el **acompañamiento del alumnado** a nivel cognitivo, emocional y educativo.

Centraliza toda la información relevante de cada alumno —datos personales, historial de juegos cognitivos, seguimientos del SOP, alertas, ficheros y comunicaciones— en un único sistema, accesible según el rol de cada usuario.

ensō **no diagnostica**. Genera indicadores que ayudan al equipo profesional a tomar decisiones.

---

## 2. Arquitectura general

| Capa | Tecnología |
| --- | --- |
| Back-end | Laravel 12 (PHP 8.4) |
| Front-end | React 19 + TypeScript + Inertia.js |
| Base de datos | PostgreSQL |
| Estilos | Tailwind CSS v4 |
| Build | Vite 7 |
| Infraestructura | Docker (PHP-FPM + Nginx + PostgreSQL) |

Inertia.js conecta Laravel y React como una única aplicación: el back-end devuelve componentes React con props tipados, sin API REST separada para las páginas. Las llamadas asíncronas (SlideOvers, búsquedas) sí usan endpoints JSON.

Los juegos cognitivos son aplicaciones independientes desarrolladas con **Phaser** (2D), **Three.js** (3D), **Tone.js** (música) y **Web Speech API** (voz). Se embeben dentro del CRM y envían resultados al sistema central al finalizar.

---

## 3. Modelo de usuarios

Existen **dos tipos de usuario** en el sistema, gestionados en tablas separadas:

### 3.1 Usuarios Monlau (`users` + `users_data`)


- Son los **usuarios del colegio**: alumnos, profesores, familiares legales, personal.
- Se **sincronizan automáticamente** con la base de datos del centro (Alexia, ERP escolar). Campo clave: `alexia_guid_persona`.
- Se autentican mediante **Azure AD** (Microsoft). Sus grupos de AD se importan automáticamente en `ad_groups`.
- Tienen datos completos: nombre, apellidos, DNI, dirección, NS, fecha de nacimiento, cursos matriculados (`users_courses`), etc.

### 3.2 Usuarios Enso (`enso_users`)

- Son los **usuarios del propio CRM ensō**. Pueden ser de dos orígenes:
  - **`source = 'local'`**: usuarios externos (psicólogas externas, consultores, etc.) creados manualmente en ensō. Se autentican con email/contraseña.
  - **`source = 'ad'`**: usuarios de Monlau que han sido enlazados al sistema Enso. Se vinculan mediante `external_user_id → users.id`.
- Todos los roles, grupos, juegos, seguimientos, mensajes y citas del CRM operan sobre `enso_users`, nunca directamente sobre `users`.

```
users (Monlau)
    └── enso_users (source='ad', external_user_id → users.id)
enso_users (source='local')  ← usuarios externos, sin vinculación
```

### 3.3 Flujo de login para usuarios de Monlau (Microsoft OAuth)

Cuando un usuario de Monlau entra por primera vez (o en sesiones sucesivas), se ejecuta el siguiente flujo en `MicrosoftAuthController@callback`:

> La ruta es `GET /auth/microsoft/callback` (no `/auth/azure/callback` — el controlador se llama `MicrosoftAuthController`).

```
1. OAuth Azure (Socialite) → perfil del usuario (email, nombre, azure_id)
2. Upsert en enso_users (source='AD', external_user_id → users.id por email)
3. Microsoft Graph API: GET /me/memberOf → lista de azure_group_id
4. Upsert de esos grupos en ad_groups
5. Sync de membresías en enso_user_ad_groups (usuario ↔ sus grupos de AD)
6. Añadir al usuario a los enso_groups que incluyan sus ad_groups (via enso_groups_ad)
7. Resolver rol activo (ver sección 5.3) → redirigir al dashboard correspondiente
```

> **Nota:** Los pasos 3–6 requieren las tablas `enso_user_ad_groups` y la integración con Microsoft Graph API. Ver `DB_GAPS.md` gaps #1 y #2.

---

## 4. Modelo de grupos

### 4.1 Grupos de AD (`ad_groups`)

- Sincronizados desde Azure AD. Contienen los grupos reales del colegio (clases, departamentos, etc.).
- Campo clave: `azure_group_id`.
- Son de solo lectura desde ensō; se sincronizan automáticamente.
- Los miembros de un grupo AD son los usuarios de Monlau que pertenecen a ese grupo en Azure.
- La membresía usuario↔grupo AD se persiste en `enso_user_ad_groups` en cada login (ver Sección 3.3). Los miembros de un AD group solo son visibles para los que han hecho al menos un login.

> **Nota de esquema:** La tabla `enso_user_ad_groups` no está en el `init.sql` actual. Ver `DB_GAPS.md` gap #2.

### 4.2 Grupos Enso (`enso_groups`)

- Creados **manualmente** en ensō por el administrador.
- Composición flexible: pueden contener:
  - **Usuarios Enso** individuales → tabla `enso_users_groups`
  - **Grupos de AD** completos → tabla `enso_groups_ad`
- Ejemplo: el grupo Enso "Alumnado ESO con seguimiento" puede incluir alumnos concretos (`enso_users_groups`) más toda la clase "1r ESO A" de AD (`enso_groups_ad`).

```
enso_groups
    ├── enso_users_groups  → enso_users (miembros directos)
    └── enso_groups_ad     → ad_groups  (grupos AD incluidos)
```

---

## 5. Roles y permisos

### 5.1 Los 5 roles de ensō

Los roles son **fijos e inmutables** (no se pueden crear nuevos). Están seedados en `enso_roles`:

| ID | Nombre | Perfil |
| --- | --- | --- |
| 0 | Admin | Administrador del sistema |
| 1 | SOP | Equipo de orientación/psicólogas |
| 2 | Teacher | Docente de clase |
| 3 | Student | Alumno |
| 4 | family | Familiar legal (familia) |

### 5.2 Slugs de permisos

Los roles se componen de **slugs** (`enso_slugs`). Un slug identifica un permiso concreto, por ejemplo `page.games`, `page.users`, `page.groups`. La relación rol↔slug se gestiona en `enso_slugs_roles`.

Los slugs **sí son modificables** por el Admin: se pueden añadir o quitar slugs de un rol desde `Admin/Directory/Roles` mediante el `RoleSlideOver`.

### 5.3 Asignación de roles

Un rol puede asignarse en **tres niveles**, evaluados en orden de prioridad (el primero que aplica gana):

| Prioridad | Nivel | Entidad receptora | Tabla |
| --- | --- | --- | --- |
| 1 (mayor) | Directa | Usuario individual (`enso_users`) | `enso_roles_assignations` |
| 2 | Via grupo Enso | Grupo Enso (`enso_groups`) | `enso_roles_group_assignations` ❌ falta |
| 3 (menor) | Via grupo AD | Grupo de AD (`ad_groups`) | `enso_roles_ad_group_assignations` ❌ falta |

La resolución se ejecuta en `EnsoUser::activeRole()` al hacer login. Actualmente solo opera el nivel 1.

> **Nota de esquema:** Los niveles 2 y 3 requieren tablas que aún no existen. Ver `DB_GAPS.md` gap #1.

---

## 6. Módulo de juegos cognitivos

### 6.1 Juegos implementados (`enso_games` + `registry.tsx`)

Hay **22 juegos cognitivos** implementados como componentes React nativos, organizados por dominio. Cada uno está registrado en `registry.tsx` con su slug:

| Dominio | Juegos (componente) |
| --- | --- |
| Atención | Go/No-Go (`Gonogo`), Stop Signal (`StopSignal`), Atención Sostenida (`SustainedAttention`), Atención Visual (`VisualAttention`), Atención Auditiva (`AuditoryAttention`) |
| Memoria | Visual Memory (`VisualMemory`), Reverse Sequence (`ReverseSequence`) |
| Planificación | Torre de Hanoi (`TowerOfHanoi`), Trail Making (`TrailMaking`), Secuencias Lógicas (`LogicalSequences`), Regla Oculta (`HiddenRule`) |
| Lenguaje | Known Words (`KnownWords`), Decisión Léxica (`LexicalDecision`), Words Box (`WordsBox`), Conciencia Fonológica (`PhonologicAwerness`) |
| Visuoespacial | Ubongo (`Ubongo`), Figuras Superpuestas (`OverlappedFigures`), Búsqueda Visual (`VisualSearch`), Discriminación Cromática (`ColorDiscrimination`) |
| Musical | Secuencia Melódica (`MelodicSequence`), Memoria Rítmica (`RhythmMemory`) |
| Voz | VoiceFlow — reconocimiento de voz multilingüe ES/CA/EN (`VoiceFlow`) |

### 6.2 Colecciones (`enso_collections`)

Una colección es un **conjunto de juegos** con configuración de parámetros (errores mínimos/máximos, tiempo mínimo/máximo):

```
enso_collections
    └── enso_collections_games (collection_id, game_id, min_errors, max_errors, min_time, max_time)
```

Las colecciones se asignan a **cursos** (`enso_collections_courses`) y/o a **grupos Enso** (`enso_collections_groups`). Todo alumno matriculado en ese curso o perteneciente a ese grupo tiene acceso a las colecciones asignadas.

La query de juegos pendientes para un alumno es la unión de tres fuentes:
```
Colecciones pendientes =
  colecciones asignadas a su curso                           (enso_collections_courses)
  UNION
  colecciones asignadas a sus grupos Enso directos           (enso_collections_groups via enso_users_groups)
  UNION
  colecciones asignadas a grupos Enso que incluyen su AD group (enso_collections_groups via enso_groups_ad)
```

> **Nota de esquema:** La tabla `enso_collections_groups` no está en el `init.sql` actual. Ver `DB_GAPS.md` gap #4.

### 6.3 Resultados de juego (`enso_games_sessions`)

Cuando un alumno completa un juego:
- Se registra en `enso_games_sessions` con `num_errors`, `duration`, `collection_game_id` y `student_id`.
- El SOP puede marcar una sesión como inválida (`is_valid = false`) desde el StudentReport, para excluirla del análisis sin eliminarla.
- El alumno no recibe correcciones ni valoraciones visibles.
- Los resultados alimentan el perfil cognitivo del alumno, visible para SOP, Teacher y Admin en el módulo de informe (`StudentReport`).

---

## 7. Módulo de seguimiento SOP (`enso_sop_tracking`)

El equipo SOP puede añadir **notas de seguimiento** vinculadas a un alumno (`student_id → enso_users.id`). Cada entrada tiene:
- Fecha del seguimiento
- Texto libre (notas cualitativas: observaciones, decisiones, relación con resultados)
- Adjunto PDF opcional (almacenado en `enso_files`)

El historial de seguimientos se muestra en el módulo `StudentReport`, accesible desde `/sop/students/{id}/report`, `/teacher/students/{id}/report` y `/admin/users/{id}/report`.

La lógica de carga está centralizada en el trait `LoadsStudentReport` compartido entre los tres controladores.

---

## 8. Estado de ánimo del alumno

Al entrar en su dashboard, el alumno puede registrar cómo se siente ese día mediante el `MoodSelector` (`bad / regular / good / great`). El registro se guarda en `POST /student/mood` y es visible para el SOP como indicador cualitativo adicional.

> **Nota de esquema:** La tabla `enso_student_moods (student_id, mood, date)` no está en `init.sql` todavía. Ver `DB_GAPS.md`.

---

## 9. Módulo de comunicación

### 9.1 Mensajería interna (`enso_messages` + `enso_messages_recipients`)

Sistema de mensajería entre usuarios con soporte para To, CC y BCC (`enso_recipient_type`). Usado principalmente desde `Shared/Inbox`.

### 9.2 Chat SOP–Alumno (`Sop/Chat` + `Alumn/MySpace`)

Canal de comunicación directo entre el SOP y un alumno. Flujo:

1. El alumno solicita el chat desde `Alumn/MySpace`.
2. La solicitud queda en estado `pending_family`: el familiar legal debe aprobarla desde `Family/Dashboard`.
3. Una vez aprobada (`approved`), SOP y alumno pueden chatear.
4. El SOP puede cerrar el chat (`closed`).

Estados posibles: `none` → `pending_family` → `pending_sop` → `approved` → `closed`.

---

## 10. Módulo de citas (`enso_appointments`)

Gestión de citas con asistentes (`enso_appt_user`). Sincronización opcional con Outlook/Teams vía `outlook_event_id`. Visible en `Sop/Calendar`.

---

## 11. Módulo de ficheros (`enso_files`)

Almacén de ficheros vinculado a cualquier entidad del sistema (`table_name` + `fk_id`). Los ficheros pueden ser subidos manualmente o generados automáticamente por el sistema (flag `isAutoGenerated`).

Gestionado desde `Admin/Files` (vista admin) y dentro del `StudentsSlideOver` (vista SOP/Teacher).

---

## 12. Tags (`enso_tags` + `enso_tag_relations`)

Sistema de etiquetado transversal: cualquier entidad (`table_name` + `fk_id`) puede tener tags. Los tags tienen nombre y color. Se gestionan desde `Admin/Settings`.

---

## 13. Alertas e indicadores

ensō genera **indicadores automáticos** a partir de los resultados de juegos:

- Caída progresiva de atención
- Altos niveles de impulsividad repetidos
- Diferencias significativas entre áreas cognitivas
- Resultados muy inestables en el tiempo

Se reflejan en el campo `risk` de los alumnos (`'low' | 'medium' | 'high'`) y se muestran al SOP en `Sop/Dashboard` (tabla de alertas) y en `Sop/Cases/Students`.

---

## 14. Informes y IA

### ensō·Insight
Analiza patrones en los resultados de juegos. Detecta tendencias: cambios bruscos, inestabilidad, diferencias significativas entre dominios.

### ensō·Report
Genera resúmenes textuales a partir de datos procesados. Ayuda a redactar informes pedagógicos sin lenguaje clínico. Los informes se exportan a PDF.

Ambas IA operan en **segundo plano** (jobs de Laravel Queue), nunca bloquean la interfaz.

---

## 15. Datos de referencia (tablas de soporte)

| Tabla | Descripción |
| --- | --- |
| `centers` | Centros educativos (La Sagrera, La Maquinista) |
| `training_areas` | Áreas formativas (ESO, Bachillerato, FP…) |
| `courses` | Cursos dentro de un centro y área formativa |
| `countries` / `provinces` / `cities` | Geografía para datos personales |
| `document_types` | Tipos de documento (DNI, NIE, pasaporte…) |
| `enso_relation_types` | Tipos de relación familiar (padre, madre, familiar legal…) |
