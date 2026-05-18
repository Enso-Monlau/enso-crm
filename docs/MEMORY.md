# ensō CRM — Guía de la Memoria Técnica

> Documento de referencia para redactar la memoria técnica del proyecto. Para cada sección se indica de dónde proviene el contenido y qué diagramas son necesarios.

---

## Esquema de la memoria

### Agradecimientos
- **Contenido**: redactar libremente.

---

### Resumen
- **Contenido**: resumen ejecutivo del proyecto (máx. 1 página). Sintetiza el problema, la solución, el stack y el resultado.

---

### Abstract
- **Contenido**: versión en inglés del resumen.

---

### Índice
- Generado a partir del esquema final.

---

### 1. Motivación y objetivos

#### 1.1 Contexto del proyecto

##### 1.1.1 Qué es ensō
- **Contenido**: describir qué es ensō, para quién está pensado y cuál es su propósito central (`docs/internal/Context.md` §1).

##### 1.1.2 Problema
- Herramientas dispersas, sin historial, sin indicadores de riesgo automatizados.
- **Contenido**: desarrollar el problema a partir de `docs/internal/Context.md`.

##### 1.1.3 Objetivos
- Objetivo principal: CRM interno para el equipo SOP y psicólogas.
- **Contenido**: detallar objetivos específicos y funcionales del proyecto.

#### 1.2 Responsabilidades del equipo
- **Contenido**: describir el reparto de tareas y responsabilidades entre los miembros del equipo.

---

### 2. Análisis de requerimientos

#### 2.1 Actores del sistema
→ Sección 5 de `ARCHITECTURE.md` (Sistema de roles y permisos).
→ `docs/ROLES.md` (mapa de rutas por rol).

Actores: **admin**, **sop**, **teacher**, **student**, **tutor**.

#### 2.2 Casos de uso principales
- Gestión de usuarios y grupos (admin)
- Seguimiento de alumnos: sesiones de juego, SOP tracking, alertas de riesgo (sop, teacher)
- Juego gamificado y chat SOP (student)
- Aprobación de sesiones y solicitudes de chat (tutor)
- Gestión de colecciones y ejercicios (sop, teacher)

#### 2.3 Requerimientos no funcionales
- Autenticación vía Azure AD (OAuth 2.0) para usuarios Monlau
- Comunicación en tiempo real (WebSockets) para el chat y notificaciones
- Arquitectura monolítica sin REST API pública
- Diseño gamificado para alumnos (layout diferenciado)

---

### 3. Planificación y metodología de trabajo
- Metodología, fases, diagrama de Gantt.
- **Contenido**: redactar libremente (sprint history de git, tickets, etc.).
- **Herramientas de organización**:
  - **Linear**: gestión de tareas e issues. Cada issue de Linear tiene su rama de git asociada (`ens-XX`). Ver `docs/Organization.md`.
  - **Notion**: documentación de producto, planning y memoria del equipo.
  - **Claude Code (MCP-Docs)**: documentación técnica continua asistida por IA. Ver `ARCHITECTURE.md` §18 y `docs/Organization.md`.

---

### 4. Arquitectura y decisiones técnicas
→ `docs/ARCHITECTURE.md` secciones 1–3, 10, 13, 14, 15.

#### 4.1 Stack tecnológico
→ `ARCHITECTURE.md` §1 (tabla de tecnologías).

#### 4.2 Arquitectura monolítica con Inertia.js
→ `ARCHITECTURE.md` §2.

**Diagrama necesario ★**: Ciclo de vida SPA — Request → Laravel → Inertia → React (primera carga vs. navegación).

#### 4.3 Comunicación en tiempo real (Laravel Reverb)
→ `ARCHITECTURE.md` §3.

**Diagrama necesario ★**: Flujo de notificación WebSocket (acción servidor → Reverb → canal → Header.tsx → UI).

#### 4.4 Infraestructura y Despliegue
→ `ARCHITECTURE.md` §15 (Infraestructura y Despliegue).

- Orquestación Docker: PHP-FPM, Nginx, PostgreSQL, n8n, Laravel Reverb.
- Nginx actúa como proxy inverso; PHP-FPM no expuesto directamente.
- n8n self-hosted como servicio SMTP delegado (credenciales fuera del CRM).

**Diagrama necesario ★**: Arquitectura de red — Nginx → PHP-FPM → PostgreSQL / Reverb / n8n.

#### 4.5 Sistema de Diseño y Estilos
→ `ARCHITECTURE.md` §13 (Sistema de Diseño y UI/UX).

- Soft UI como guía visual: superficies suaves, sombras sutiles, tipografía Inter/Mono.
- Tailwind v4 sin archivo de configuración (`@tailwindcss/vite`); prohibición de clases arbitrarias.
- Variables CSS semánticas: `bg-bg-card`, `text-text-main`, `bg-brand-surface`…
- Variables por etapa educativa: `--color-fp-primary`, `--color-eso-surface`…
- Estructura atómica: `ui/` (átomos) → `shared/` (compuestos) → `modules/` (bloques funcionales).

---

### 5. Implementación del Sistema

> Esta sección integra la explicación técnica ("bajo el capó") con la descripción funcional ("qué puede hacer cada rol"), organizada por dominio para evitar redundancias.

#### 5.1 Sistema de Autenticación Dual y Activación
→ `ARCHITECTURE.md` §6 (Azure AD + login local) y §12 (creación y activación de usuarios locales).

**Diagrama necesario ★**: Flujo de autenticación mixto — ramificación entre Azure AD (OAuth 2.0) y login local con activación vía n8n Webhook.

- **Usuarios Monlau (Azure AD)**: OAuth 2.0 + Microsoft Graph API → upsert de grupos AD → resolución de rol activo.
- **Usuarios externos (locales)**: admin crea usuario → `ActivationService` genera token (64 chars, TTL 48 h) → n8n envía email SMTP → usuario establece contraseña → cuenta activa.
- Token de activación de un solo uso; se elimina de la BD tras completar el flujo.

#### 5.2 Control de Acceso y Roles (RBAC)
→ `ARCHITECTURE.md` §5.
→ `docs/ROLES.md` (tabla completa de slugs por rol y mapa de rutas).

**Diagrama necesario ★**: Jerarquía de roles — cascada de resolución en 3 niveles (directa → grupo Enso → grupo AD → fallback student).

- Cinco roles inmutables: `admin`, `sop`, `teacher`, `student`, `tutor`.
- Middleware `role:X` + `slug:X` en cada ruta protegida.
- `EnsoUser::activeRole()` evalúa los tres niveles de asignación; el primero que aplica gana.

#### 5.3 Motor de Juegos y Colecciones Cognitivas
→ `ARCHITECTURE.md` §7 y §8. → `docs/internal/GAME_PLAY_FLOW.md`.

**Diagrama necesario ★**: Flujo de sesión de juego y alertas — colección → dashboard → Play.tsx → resultado → evaluación risk_rules → alerta.

**Sub-secciones** (contenido ya redactado en el Word, pendiente de numerar explícitamente):
- **5.3.1** Catálogo de juegos y motores gráficos — 22 juegos en 7 categorías (atención, memoria, planificación, lenguaje, visuoespacial, musical + VoiceFlow). Los motores Phaser/Three.js/Tone.js se usan **dentro** de los componentes React, no como aplicaciones iframe separadas.
- **5.3.2** Reproductor dual `Play.tsx` — modo React nativo (`registry.tsx`) vs. modo iframe (`postMessage`). Actualmente los 22 juegos usan el modo nativo; el iframe es fallback para futuros juegos externos.
- **5.3.3** Colecciones y parámetros de configuración — `min/max_errors`, `min/max_time`, `xp`, `risk_rules` (JSON).
- **5.3.4** Registro de sesiones y evaluación automática de riesgo — `enso_game_sessions`, `risk_rules` → alertas `low/medium/high`.

> **Corrección factual pendiente en el Word**: VoiceFlow no es un módulo adicional a los 22 — es el juego 22 (7ª categoría). La frase "22 juegos... más un módulo VoiceFlow" implica 23 en total. Corregir a: "22 juegos: 21 en seis dominios cognitivos más VoiceFlow como categoría de reconocimiento de voz".

#### 5.4 Flujo de Comunicación y Soporte
→ `ARCHITECTURE.md` §11. → `docs/internal/TUTOR_FLOW.md`.

**Diagrama necesario ★**: Flujo WebSocket del tutor legal — alumno solicita → tutor aprueba/rechaza → evento Reverb → inbox SOP actualizado en tiempo real.

**Sub-secciones** (contenido ya redactado en el Word, pendiente de numerar explícitamente):
- **5.4.1** Chat de apoyo psicológico (alumno ↔ SOP con supervisión del tutor legal) — `enso_support_requests`, `enso_chat_messages`, canal `chat.{id}`.
- **5.4.2** Sistema de citas y Calendario SOP — `enso_appointments`, flujo `pending_tutor` si hay tutor asignado.
- **5.4.3** Mensajería interna (Inbox) — `enso_messages` con To/CC/BCC, accesible para admin, sop, teacher y tutor.

#### 5.5 Procesamiento Asíncrono e Inteligencia Artificial (ensō·Insight y ensō·Report)
→ `ARCHITECTURE.md` §14 (Procesamiento asíncrono y jobs).
→ `docs/internal/Context.md` §14.

- Los jobs de Laravel Queue ejecutan el análisis en segundo plano sin bloquear la interfaz.
- **ensō·Insight**: analiza patrones en los resultados de juegos. Detecta: caídas progresivas de atención, altos niveles de impulsividad, diferencias significativas entre dominios cognitivos, resultados muy inestables en el tiempo. Actualiza el campo `risk` del alumno (`low | medium | high`) y genera alertas visibles en `Sop/Dashboard`.
- **ensō·Report**: genera resúmenes textuales a partir de los datos procesados por Insight. Facilita la redacción de informes pedagógicos sin lenguaje clínico. Los informes se exportan a PDF.
- Ambos jobs se encolan automáticamente tras guardar sesiones de juego o al solicitar explícitamente un informe.
- Los jobs fallidos se registran en `failed_jobs` y pueden reinspeccionarse con `php artisan queue:failed`.

#### 5.6 Ficha Integral del Alumno (SOP Tracking, Sesiones y Estado de Ánimo)
→ `ARCHITECTURE.md` §16 (Informe de alumno). → `docs/internal/Context.md` §7–8.

**Sub-secciones**:
- **5.6.1** Estado de ánimo diario — `MoodSelector` (bad/regular/good/great) → `POST /student/mood` → `enso_student_moods`. **[FALTA — contenido nuevo a insertar]**
- **5.6.2** Historial de sesiones de juego y toggle de validez (`PATCH /api/game-sessions/{id}/is-valid`).
- **5.6.3** Seguimientos cualitativos del SOP (`enso_sop_tracking`) con adjuntos PDF y edición inline.
- **5.6.4** Arquitectura compartida: trait `LoadsStudentReport` — misma consulta para SOP, Teacher y Admin.

> **Bug estructural en el Word**: los últimos dos párrafos del 5.6 redactado contienen el contenido de AdminRequests (pertenece únicamente al 5.7). Eliminar esa duplicación del 5.6.

#### 5.7 Sistema de solicitudes al administrador (AdminRequests)
→ `ARCHITECTURE.md` §17.

- Formulario disponible en el dashboard de SOP y Teacher para enviar solicitudes al admin (sugerencias, creación de usuario, cambio de rol, otros).
- El admin gestiona las solicitudes desde su propio dashboard (ver, resolver, desestimar).

---

### 6. Modelo de Datos

#### 6.1 Diseño de la base de datos
→ `ARCHITECTURE.md` §9 (entidades principales).
→ `docs/internal/DB_GAPS.md` (gaps identificados).

- Motor: PostgreSQL 16. Queries con `ILIKE` para búsquedas insensibles a mayúsculas.
- Soft deletes en todas las entidades críticas.
- Dos tipos de usuario: `users` (Monlau, sincronizado con Alexia ERP) y `enso_users` (CRM, `source = 'local' | 'ad'`).

#### 6.2 Relaciones principales y Entidad-Relación

**Diagrama necesario ★**: ERD simplificado — entidades principales y relaciones clave (sin todos los campos).

Entidades: `enso_users`, `enso_groups`, `ad_groups`, `enso_roles`, `enso_collections`, `enso_games`, `enso_game_sessions`, `enso_support_requests`, `enso_chat_messages`, `enso_appointments`, `enso_sop_tracking`.

---

### 7. Seguridad

#### 7.1 Autenticación y sesiones
- Sesiones Laravel con `Session::regenerate()` en cada login (previene session fixation).
- Contraseñas locales con `bcrypt` vía cast `hashed` de Eloquent; `null` hasta la activación.
- OAuth 2.0 + PKCE vía Azure AD para usuarios Monlau (sin contraseñas en el sistema).
- CSRF protegido por defecto en todas las rutas `web` de Laravel.
- **Token de activación**: 64 bytes aleatorios (`Str::random(64)`), unicidad garantizada por BD, TTL de 48 horas. El token se borra de la BD una vez usado (un solo uso). Las rutas `/activate/{token}` están bajo middleware `guest`.
- Credenciales SMTP no almacenadas en el CRM: el workflow n8n es el único que las contiene.

#### 7.2 Autorización (RBAC)
- Middleware `CheckEnsoRole` (`role:X`) en todas las rutas protegidas.
- Middleware `CheckEnsoSlug` (`slug:X`) para permisos granulares.
- No hay acceso a ninguna ruta protegida sin sesión autenticada y rol validado.

#### 7.3 Aislamiento de datos entre roles
- Los controladores filtran explícitamente por `user_id` o por grupos del rol autenticado.
- Un alumno no puede leer datos de otro alumno; un tutor solo ve a sus hijos.
- Las rutas `/api/*` (SlideOvers) aplican el mismo middleware de rol.

#### 7.4 Validación de entrada
- Todas las peticiones `POST/PUT` pasan por `FormRequest` o `validate()` de Laravel.
- Las queries usan Eloquent (Query Builder parametrizado) → inmune a SQL injection.
- Las respuestas Inertia no exponen datos no tipados (props explícitos por página).

#### 7.5 WebSockets
- Canales privados autenticados vía `routes/channels.php`.
- El canal `private-chat.{id}` verifica que el usuario es el SOP, admin o el alumno propietario.
- El canal `private-sop.inbox` es accesible únicamente por los roles `sop` y `admin`.

#### 7.6 Infraestructura
- Nginx actúa como proxy inverso; PHP-FPM no expuesto directamente.
- Variables sensibles (claves Azure, Reverb secrets) gestionadas vía `.env` (no en el repositorio).
- Soft deletes en todas las entidades críticas (nunca se borra en duro desde el CRM).

---

### 8. Conclusiones y Trabajo Futuro

#### 8.1 Objetivos alcanzados
- **Contenido**: redactar libremente a partir de los objetivos definidos en §1.1.3 y las funcionalidades implementadas en §5.

#### 8.2 Limitaciones actuales
→ `docs/internal/DB_GAPS.md` y `docs/internal/FRONTEND_GAPS.md`.

> Nota: estos documentos son de carácter histórico y reflejan el estado durante el desarrollo. Para el estado actual, verificar el código.

**Gaps de base de datos pendientes:**
- Columna `teacher_id` en `enso_groups` (bloquea asignación de tutor de clase a grupo).
- Tablas `enso_roles_group_assignations` y `enso_roles_ad_group_assignations` (niveles 2 y 3 del RBAC sin operativos — `activeRole()` solo usa el nivel 1 actualmente).
- PK de historial de partidas: actualmente la tabla `enso_games_sessions` tiene `id` autoincremental y permite múltiples sesiones por alumno y juego.

**Gaps de front-end pendientes:**
- `Tutor/Chat` — el tutor legal no puede leer el chat una vez aprobado.
- `Sop/Reports` — generación y descarga de informes PDF (ensō·Report).
- `Admin/Directory/Courses` — gestión de cursos y áreas formativas.

#### 8.3 Trabajo futuro
- Implementar los niveles 2 y 3 de resolución de rol (`EnsoUser::activeRole()`).
- Habilitar historial completo de sesiones de juego y gráficos de evolución en la ficha del alumno.
- Completar el flujo de informes PDF (`ensō·Report` + `Sop/Reports`).
- Añadir la vista de chat para el tutor legal (`Tutor/Chat`).
- Sincronización bidireccional con Outlook/Teams para las citas del calendario SOP.
- Gestión de cursos y áreas formativas desde el panel de administración.

---

## Diagramas necesarios

Los siguientes 6 diagramas son obligatorios para la memoria. Todos los flujos están documentados en los archivos indicados.

| # | Diagrama | Prioridad | Fuente |
|---|---|---|---|
| 1 | **Arquitectura de red e infraestructura** — Nginx → PHP-FPM → PostgreSQL / Reverb / n8n | ★★★ | `ARCHITECTURE.md` §1, §15 |
| 2 | **Ciclo de vida SPA (Inertia)** — Request → Laravel → Inertia → React (primera carga vs. navegación) | ★★★ | `ARCHITECTURE.md` §2 |
| 3 | **Flujo de autenticación mixto** — Azure AD (OAuth) vs. login local + activación vía n8n | ★★★ | `ARCHITECTURE.md` §6, §12 |
| 4 | **Jerarquía de roles (RBAC)** — cascada de resolución: directa → grupo Enso → grupo AD → fallback | ★★★ | `ARCHITECTURE.md` §5 |
| 5 | **Flujo de sesión de juego y alertas** — colección → reproducción (nativo/iframe) → resultado → risk_rules → alerta | ★★★ | `ARCHITECTURE.md` §7–8 |
| 6 | **Flujo WebSocket del tutor legal** — alumno solicita → tutor aprueba/rechaza → evento Reverb → inbox SOP | ★★★ | `ARCHITECTURE.md` §11 |

---

## Documentos de referencia

### Entregable (incluidos en `docs/`)

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arquitectura completa: stack, Inertia, WebSockets, estructura de código, RBAC, auth, juegos, colecciones, modelo de datos, convenciones, flujo de comunicación, UI/UX, procesamiento asíncrono, infraestructura, SDD |
| [ROLES.md](ROLES.md) | RBAC detallado: 5 roles, todos los slugs, mapa de rutas por rol, flujo de aprobación de apoyo psicológico |
| [Organization.md](Organization.md) | Metodología de organización del proyecto: Linear, Notion, SDD con Claude (MCP-Docs) |

### Internas (en `docs/internal/`, referencia de desarrollo)

| Documento | Contenido |
|---|---|
| `internal/ROUTING.md` | Todos los controladores con queries, validaciones y shapes de respuesta |
| `internal/Context.md` | Contexto funcional completo: módulos, modelo de datos, integraciones |
| `internal/GAME_PLAY_FLOW.md` | Detalle técnico del reproductor: slugs, registry, controladores |
| `internal/TUTOR_FLOW.md` | Flujo completo del tutor: chat, citas, WebSocket, restricciones |
| `internal/DB_GAPS.md` | Gaps del esquema de BD identificados durante el desarrollo (histórico) |
| `internal/FRONTEND_GAPS.md` | Estado de implementación del front-end (histórico) |
| `internal/n8n_guide.md` | Configuración de n8n y flujo de invitación de usuarios |
