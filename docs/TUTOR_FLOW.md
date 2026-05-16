# Flujo del Tutor Legal

## Contexto

El tutor legal es el responsable legal de uno o varios alumnos (relación via `enso_tutor_student`). Accede al sistema en `/family/dashboard` con rol `tutor`.

---

## Base de datos

### Tablas modificadas

**`enso_appointments`** — añadidos:
- `student_id` (FK nullable → `enso_users`) — alumno al que va dirigida la sesión
- `sop_id` (FK nullable → `enso_users`) — SOP que la solicitó
- `status` (`pending_tutor` | `approved` | `rejected`, default `approved`)

> Las citas sin alumno (internas del equipo SOP) se crean con `status = 'approved'` directamente.
> Las citas con un alumno como asistente se crean con `status = 'pending_tutor'` y requieren aprobación.

### Tablas nuevas

**`enso_support_requests`**
| Campo | Tipo | Descripción |
|---|---|---|
| `id` | bigint PK | |
| `student_id` | FK `enso_users` | Alumno que solicita o recibe la solicitud |
| `sop_id` | FK nullable `enso_users` | SOP asignado (se asigna al acceder al chat) |
| `requested_by` | `student` \| `sop` | Quién inició la solicitud |
| `status` | `pending_tutor` \| `approved` \| `rejected` \| `closed` | Estado del flujo |
| `created_at`, `updated_at` | timestamps | |

**`enso_chat_messages`**
| Campo | Tipo | Descripción |
|---|---|---|
| `id` | bigint PK | |
| `support_request_id` | FK `enso_support_requests` | Conversación a la que pertenece |
| `sender_id` | FK `enso_users` | Quien envía el mensaje |
| `content` | text | Contenido del mensaje |
| `sent_at` | timestamp | Momento de envío |
| `deleted_at` | softDelete | |

---

## Flujo: Chat alumno ↔ SOP

```
Alumno (MySpace) → POST /student/support-request
    → crea EnsoSupportRequest { status: pending_tutor, requested_by: student }

Tutor (Dashboard) ve la solicitud → POST /family/chat-requests/{id}/approve
    → status → approved
    → SOP ve la conversación en /sop/chat

Tutor rechaza → POST /family/chat-requests/{id}/reject
    → status → rejected
    → Alumno ve estado "rechazado" en MySpace

Chat activo (status = approved):
  - Alumno envía: POST /student/support-request/{id}/messages
  - SOP envía:    POST /sop/chat/{id}/messages
  - Ambos se guardan en enso_chat_messages
```

## Flujo: Sesión SOP → Alumno

```
SOP (Calendario) → crea cita con alumno como asistente
    → CalendarController detecta que hay un alumno en attendees
    → EnsoAppointment { status: pending_tutor, student_id, sop_id }

Tutor (Dashboard) ve la sesión → POST /family/sessions/{id}/approve
    → status → approved
    → Alumno ve la cita en "Próximas citas" del dashboard
    → Tutor puede verla en su dashboard

Tutor rechaza → POST /family/sessions/{id}/reject
    → status → rejected
    → SOP ve la cita como "(Rechazada)" en el calendario
```

---

## Rutas

### Family (Tutor)
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/family/dashboard` | `Tutor\DashboardController@index` | Dashboard con selector de alumno |
| POST | `/family/chat-requests/{id}/approve` | `Tutor\SupportRequestController@approve` | Aprobar chat |
| POST | `/family/chat-requests/{id}/reject` | `Tutor\SupportRequestController@reject` | Rechazar chat |
| POST | `/family/sessions/{id}/approve` | `Tutor\SessionController@approve` | Aprobar sesión |
| POST | `/family/sessions/{id}/reject` | `Tutor\SessionController@reject` | Rechazar sesión |

### Student
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/student/my-space` | `Student\MySpaceController@index` | Estado actual de la solicitud |
| POST | `/student/support-request` | `Student\SupportRequestController@store` | Solicitar ayuda |
| POST | `/student/support-request/{id}/messages` | `Student\SupportRequestController@sendMessage` | Enviar mensaje |

### SOP
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/sop/chat/{caseId?}` | `Sop\ChatController@index` | Lista conversaciones + activa |
| POST | `/sop/chat/{caseId}/messages` | `Sop\ChatController@sendMessage` | Enviar mensaje |

---

## Dashboard del Tutor (`/family/dashboard`)

**Datos que recibe:**
- `students[]` — todos los alumnos a cargo
- `selectedStudent` — alumno actualmente seleccionado (via `?student=id`)
- `mood` — estado de ánimo del día (`bad | regular | good | great | null`)
- `riskLevel` — nivel de riesgo (`low | medium | high | null`)
- `gameSessions[]` — últimas 5 partidas (nombre, fecha, validez)
- `chatRequests[]` — solicitudes de chat `pending_tutor`
- `sessionRequests[]` — sesiones `pending_tutor` en el calendario

**Comportamiento:**
- Si el tutor tiene >1 alumno, aparece un selector en la parte superior
- El cambio de alumno recarga la página con `?student={id}`
- Las aprobaciones/rechazos hacen `POST` y refrescan la página

---

## Modelos nuevos/modificados

| Modelo | Archivo |
|---|---|
| `EnsoSupportRequest` | `app/Models/EnsoSupportRequest.php` |
| `EnsoChatMessage` | `app/Models/EnsoChatMessage.php` |
| `EnsoAppointment` (mod.) | añadidos `student()`, `sop()`, fillable |
| `EnsoUser` (mod.) | añadidos `supportRequests()`, `activeSupportRequest()` |

---

## Controladores nuevos

| Controlador | Archivo |
|---|---|
| `Tutor\DashboardController` | `app/Http/Controllers/Tutor/DashboardController.php` |
| `Tutor\SupportRequestController` | `app/Http/Controllers/Tutor/SupportRequestController.php` |
| `Tutor\SessionController` | `app/Http/Controllers/Tutor/SessionController.php` |
| `Student\MySpaceController` | `app/Http/Controllers/Student/MySpaceController.php` |
| `Student\SupportRequestController` | `app/Http/Controllers/Student/SupportRequestController.php` |
| `Sop\ChatController` | `app/Http/Controllers/Sop/ChatController.php` |

---

## Notas de implementación

- El chat **no usa WebSockets** (pendiente de implementación con Laravel Echo). Los mensajes se persisten con POST + optimistic update en el frontend.
- Al entrar el SOP en una conversación aprobada por primera vez, se le asigna como `sop_id` de la solicitud.
- El alumno solo ve sesiones con `status = 'approved'` en su dashboard (filtro añadido en `Student\DashboardController`).
- Las citas internas del SOP (sin alumno) se crean directamente con `status = 'approved'` y no pasan por aprobación.
- Para ejecutar en desarrollo: `php artisan migrate:fresh --seed` tras los cambios en migraciones.
