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

### 3. Planificación
- Metodología, fases, diagrama de Gantt.
- **Contenido**: redactar libremente (sprint history de git, tickets, etc.).

---

### 4. Arquitectura y decisiones técnicas
→ `docs/ARCHITECTURE.md` secciones 1–3 y 10.

#### 4.1 Stack tecnológico
→ `ARCHITECTURE.md` §1 (tabla de tecnologías).

#### 4.2 Arquitectura monolítica con Inertia.js
→ `ARCHITECTURE.md` §2.

**Diagrama necesario ★**: Ciclo de petición Inertia (primera carga vs. navegación SPA). Ver §Diagramas.

#### 4.3 Comunicación en tiempo real
→ `ARCHITECTURE.md` §3.

**Diagrama necesario ★**: Flujo de notificación WebSocket (acción servidor → Reverb → canal → Header.tsx).

#### 4.4 Decisiones técnicas clave
- Inertia.js en lugar de API REST → elimina la duplicación de lógica cliente/servidor.
- PostgreSQL con `ILIKE` → búsqueda insensible a mayúsculas sin extensión.
- Tailwind CSS v4 sin archivo de configuración → variables semánticas en el CSS.
- Juegos cognitivos como componentes React nativos o iframe → extensibilidad sin modificar el CRM.
- Laravel Reverb (self-hosted) en lugar de Pusher → sin dependencia externa de pago.
- n8n para envío de emails de activación → las credenciales SMTP quedan fuera del CRM; el workflow es modificable sin tocar código.

---

### 5. Explicación técnica del proyecto

#### 5.1 Estructura del código
→ `ARCHITECTURE.md` §4 (back-end y front-end).

#### 5.2 Sistema de autenticación
→ `ARCHITECTURE.md` §6 (Azure AD + login local) y §12 (creación y activación de usuarios locales).

**Diagrama necesario ★**: Flujo OAuth Azure AD completo (redirect → callback → upsert → sync AD groups → activeRole → dashboardPath).

Incluye:
- Flujo local: `POST /login` → `Auth::attempt` → sesión → redirect
- Flujo de activación (usuarios locales): admin crea usuario → `ActivationService` genera token → n8n envía email → usuario establece contraseña → cuenta activa

#### 5.3 Sistema de roles y permisos (RBAC)
→ `ARCHITECTURE.md` §5.
→ `docs/ROLES.md` (tabla completa de slugs por rol y mapa de rutas).

**Diagrama necesario ★**: Resolución de rol en 3 niveles (directa → grupo Enso → grupo AD → fallback student).

#### 5.4 Reproductor de juegos (Play.tsx)
→ `ARCHITECTURE.md` §7 y §8.

**Diagrama necesario ★**: Flujo completo de sesión de juego (SOP crea colección → alumno juega → POST result → evaluación risk_rules → alerta).

Incluye: los dos modos (componente React vs. iframe + postMessage).

#### 5.5 Comunicación y notificaciones (Tutor, Alumno, SOP)
→ `ARCHITECTURE.md` §11.

Cubre: flujo de chat (solicitud → aprobación tutor → chat activo → cierre) y flujo de citas (SOP crea → aprobación tutor → notificación SOP).

#### 5.6 Colecciones y parámetros de juego
→ `ARCHITECTURE.md` §8.

Campos `min_errors`, `max_errors`, `min_time`, `max_time`, `xp`, `risk_rules` (JSON).

#### 5.7 Modelo de datos
→ `ARCHITECTURE.md` §9.

**Diagrama necesario ★**: ERD simplificado (entidades principales y relaciones clave).

Entidades: `enso_users`, `enso_groups`, `ad_groups`, `enso_roles`, `enso_collections`, `enso_games`, `enso_game_sessions`, `enso_support_requests`, `enso_chat_messages`, `enso_appointments`, `enso_sop_tracking`.

---

### 6. Funcionalidades implementadas

#### 6.1 Módulo de juegos cognitivos
- 21 juegos en 6 categorías: atención, memoria, planificación, lenguaje, visuoespacial, musical.
- Reproductor dual (React nativo / iframe).
- Resultados → sesión → evaluación automática de risk_rules → alertas.
- Perfil cognitivo visible para SOP y Teacher.

#### 6.2 Seguimiento SOP
- Notas cualitativas (`enso_sop_tracking`) vinculadas al alumno.
- Indicadores de riesgo automáticos (`low / medium / high`).
- **ensō·Insight**: job en cola que analiza tendencias en resultados de juegos.
- **ensō·Report**: genera resúmenes textuales para informes pedagógicos, exportables a PDF.

#### 6.3 Colecciones y ejercicios
- SOP o Teacher crean colecciones de juegos con parámetros individuales.
- Asignación de colecciones a grupos o alumnos individuales.
- El alumno ve los juegos pendientes en su dashboard.

#### 6.4 Chat SOP–Alumno (con aprobación del tutor)
→ `ARCHITECTURE.md` §11 (flujo completo).

#### 6.5 Calendario y citas
- SOP gestiona el calendario de sesiones.
- Las citas con alumnos que tienen tutor requieren aprobación.
→ `ARCHITECTURE.md` §11 (flujo de aprobación).

#### 6.6 Gestión de usuarios y grupos (Admin)
- Directorio de usuarios: creación, edición, asignación de rol.
- **Creación de usuarios locales**: admin rellena el formulario → `POST /admin/users` → `ActivationService` genera token de activación (64 chars, TTL 48 h) → HTTP POST al webhook de n8n → n8n envía email SMTP con el enlace de activación.
- **Flujo de activación**: usuario hace clic en el enlace → `GET /activate/{token}` → establece contraseña → cuenta activa.
- Grupos manuales (`enso_groups`) + grupos Azure AD (`ad_groups`).
- Sincronización automática de grupos AD en cada login.
- Gestión de archivos adjuntos.
→ `ARCHITECTURE.md` §12 (flujo completo con diagrama de secuencia).

#### 6.7 Notificaciones en tiempo real
- WebSocket vía Laravel Reverb + Laravel Echo.
- Canales: `sop.inbox`, `notifications.user.{id}`, `chat.{id}`.
→ `ARCHITECTURE.md` §3 y §11.

#### 6.8 Autenticación dual
- Usuarios Monlau: Azure AD (OAuth 2.0 + Microsoft Graph API).
- Usuarios externos (psicólogas): email + contraseña local.
→ `ARCHITECTURE.md` §6.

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

## Diagramas necesarios

Los diagramas que siguen no están incluidos en los documentos existentes y deben crearse para la memoria. Todos los flujos están documentados en `ARCHITECTURE.md` §§ indicadas.

| # | Diagrama | Prioridad | Fuente |
|---|---|---|---|
| 1 | **Arquitectura del sistema** — monolito Laravel + Inertia + React + Reverb + PostgreSQL | ★★★ | `ARCHITECTURE.md` §2 |
| 2 | **Flujo OAuth Azure AD** — redirect → callback → Graph API → upsert → activeRole → redirect | ★★★ | `ARCHITECTURE.md` §6 |
| 3 | **Resolución de rol (RBAC 3 niveles)** — directa → grupo Enso → grupo AD → fallback | ★★★ | `ARCHITECTURE.md` §5 |
| 4 | **Flujo de sesión de juego** — colección → dashboard → Play.tsx → POST result → risk_rules | ★★★ | `ARCHITECTURE.md` §7–8 |
| 5 | **ERD simplificado** — entidades principales y relaciones (sin todos los campos) | ★★★ | `ARCHITECTURE.md` §9 |
| 6 | **Flujo de chat y aprobación** — alumno solicita → tutor aprueba → chat activo → cierre | ★★ | `ARCHITECTURE.md` §11 |
| 7 | **Flujo WebSocket de notificación** — acción → Reverb → canal → Header.tsx → UI | ★★ | `ARCHITECTURE.md` §3, §11 |
| 8 | **Flujo de activación de usuario local** — admin crea → ActivationService → n8n webhook → email → usuario activa | ★★ | `ARCHITECTURE.md` §12 |

---

## Documentos de referencia

### Entregable (incluidos en `docs/`)

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arquitectura completa: stack, Inertia, WebSockets, estructura de código, RBAC, auth, juegos, colecciones, modelo de datos, convenciones, flujo de comunicación |
| [ROLES.md](ROLES.md) | RBAC detallado: 5 roles, todos los slugs, mapa de rutas por rol, flujo de aprobación de apoyo psicológico |

### Internas (en `docs/internal/`, no incluidas en el entregable)

| Documento | Contenido |
|---|---|
| `internal/ROUTING.md` | Todos los controladores con queries, validaciones y shapes de respuesta |
| `internal/Context.md` | Contexto funcional completo: módulos, modelo de datos, integraciones |
| `internal/GAME_PLAY_FLOW.md` | Detalle técnico del reproductor: slugs, registry, controladores |
| `internal/TUTOR_FLOW.md` | Flujo completo del tutor: chat, citas, WebSocket, restricciones |
| `internal/DB_GAPS.md` | Gaps del esquema de BD identificados durante el desarrollo |
| `internal/FRONTEND_GAPS.md` | Páginas front-end pendientes de implementar |
