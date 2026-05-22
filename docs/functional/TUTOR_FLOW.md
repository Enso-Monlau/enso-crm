# Flujo del Tutor Legal

> **Estado**: Completamente implementado. Este documento describe el flujo tal como existe en producción.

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
> Las citas con un alumno **que tiene tutor asignado** se crean con `status = 'pending_tutor'`.
> Las citas con un alumno **sin tutor** se crean con `status = 'approved'` directamente (no hay tutor que las apruebe).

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

## Requisito previo: el alumno debe tener tutor

Un alumno **sin tutor legal asignado** no puede usar el flujo de chat ni el flujo de aprobación de citas:

- **MySpace**: si el alumno no tiene tutor, se muestra `NoTutorScreen` en lugar del botón de solicitud de ayuda. No puede crear `EnsoSupportRequest`.
- **Backend**: `Student\SupportRequestController@store` valida con `abort_unless($student->tutors()->exists(), 422)`.
- **Citas**: si el SOP añade a un alumno sin tutor como asistente, la cita se crea con `status = 'approved'` directamente (no entra en el flujo `pending_tutor`).

---

## Flujo: Chat alumno ↔ SOP

```
[Requisito] El alumno debe tener tutor legal asignado

Alumno (MySpace) → POST /student/support-request
    → crea EnsoSupportRequest { status: pending_tutor, requested_by: student }
    → broadcast(SupportRequestUpdated) → sop.inbox
    ← SOP ve la nueva conversación en tiempo real sin recargar

Tutor (Dashboard) ve la solicitud → POST /family/chat-requests/{id}/approve
    → status → approved
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP ve la conversación activa; campana: "Chat aprobado por tutor" (verde)

Tutor rechaza → POST /family/chat-requests/{id}/reject
    → status → rejected
    → broadcast(SupportRequestUpdated) → sop.inbox + notifications.user.{student_id}
    ← SOP campana: "Chat rechazado por el tutor" (amarillo)
    ← Lista de conversaciones del SOP se actualiza sin recargar

Chat activo (status = approved):
  - Alumno envía: POST /student/support-request/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}          (mensaje en tiempo real)
      → broadcast(StudentSentMessage) → notifications.user.{tutor_id}
      ← Tutor recibe notificación: "{nombre} ha enviado un mensaje" (amarillo)
  - SOP envía: POST /sop/chat/{id}/messages
      → broadcast(ChatMessageSent) → chat.{id}

Cierre de conversación:
  - SOP cierra:    POST /sop/chat/{id}/close → status → closed
  - Alumno cierra: POST /student/support-request/{id}/close → status → closed
  - Ambos hacen broadcast(SupportRequestUpdated) → sop.inbox
  ← Lista de chats y panel derecho del SOP se actualizan sin recargar
  ← En la vista cerrada se muestran todos los mensajes (solo lectura)
```

## Flujo: Sesión SOP → Alumno (citas/appointments)

```
SOP (Calendario) → crea cita con alumno como asistente
    → CalendarController detecta al alumno y comprueba si tiene tutor
    → Si tiene tutor:  EnsoAppointment { status: pending_tutor, student_id, sop_id }
    → Si no tiene tutor: EnsoAppointment { status: approved, student_id, sop_id }

Tutor (Dashboard) ve la sesión → POST /family/sessions/{id}/approve
    → status → approved
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP campana: "Sesión aprobada por el tutor" (verde)
    ← Calendario recarga datos automáticamente (sin recargar página)

Tutor rechaza → POST /family/sessions/{id}/reject
    → status → rejected
    → broadcast(AppointmentUpdated) → notifications.user.{sop_id}
    ← SOP campana: "Sesión rechazada por el tutor" (rojo)
    ← Calendario recarga datos automáticamente
    ← Badge amarillo con TriangleAlert en el día del calendario
    ← Slide-over: banner amarillo "Rechazada por el tutor de: {nombre}", campos deshabilitados
```

---

## Notificaciones en tiempo real (WebSocket)

### Canales de broadcasting

| Canal | Tipo | Acceso |
|---|---|---|
| `private chat.{support_request_id}` | Privado | SOP, admin, alumno dueño |
| `private notifications.user.{user_id}` | Privado | El propio usuario |
| `private sop.inbox` | Privado | SOP y admin |

### Eventos

| Evento | Canal(es) | Emisor | Payload |
|---|---|---|---|
| `ChatMessageSent` | `chat.{id}` | Alumno o SOP | Datos del mensaje (id, contenido, hora) |
| `StudentSentMessage` | `notifications.user.{tutor_id}` | `Student\SupportRequestController` | `{ studentName }` |
| `SupportRequestUpdated` | `sop.inbox` + `notifications.user.{student_id}` | Controllers de SupportRequest | `{ conversation: {...}, tutorName }` |
| `AppointmentUpdated` | `notifications.user.{sop_id}` | `Tutor\SessionController` | `{ id, title, status, tutorName, dateLabel }` |

### Qué recibe cada rol en tiempo real

**SOP** (escucha `sop.inbox` + `notifications.user.{sopId}`):
- Nueva conversación creada por alumno → aparece en el inbox del chat
- Conversación aprobada/rechazada/cerrada → se actualiza el inbox y el panel activo
- Chat rechazado por tutor → campana amarilla
- Chat aprobado por tutor → campana verde
- Sesión aprobada por tutor → campana verde + calendario recarga
- Sesión rechazada por tutor → campana roja + calendario recarga + badge warning

**Tutor** (escucha `notifications.user.{tutorId}`):
- `StudentSentMessage` → campana amarilla: "{nombre alumno} ha enviado un mensaje"
- `AppointmentUpdated` → campana verde/roja según estado de la cita

**Alumno** (escucha `notifications.user.{studentId}`):
- `SupportRequestUpdated` → recibe cambios de estado de su solicitud de chat

---

## Comportamiento del inbox SOP en tiempo real

El panel de chat SOP (`Sop/Chat.tsx`) gestiona la lista de conversaciones en estado local (`useState`). Cuando llega un evento `SupportRequestUpdated` por WebSocket:

- Si la conversación ya existe en la lista → se mueve al principio con el estado actualizado
- Si es nueva y tiene un estado mostrable → se inserta al principio
- El panel derecho usa `liveActive` (derivado de la lista en estado) → refleja el nuevo estado al instante sin recargar

Esto significa que si el alumno cierra el chat mientras el SOP lo tiene abierto, el panel derecho pasa a "Cerrado" y el input se deshabilita en cuestión de segundos.

---

## Rutas

### Family (Tutor)
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/family/dashboard` | `Tutor\DashboardController@index` | Dashboard con selector de alumno |
| POST | `/family/chat-requests/{id}/approve` | `Tutor\SupportRequestController@approve` | Aprobar chat → emite `SupportRequestUpdated` |
| POST | `/family/chat-requests/{id}/reject` | `Tutor\SupportRequestController@reject` | Rechazar chat → emite `SupportRequestUpdated` |
| POST | `/family/sessions/{id}/approve` | `Tutor\SessionController@approve` | Aprobar sesión → emite `AppointmentUpdated` |
| POST | `/family/sessions/{id}/reject` | `Tutor\SessionController@reject` | Rechazar sesión → emite `AppointmentUpdated` |

### Student
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/student/my-space` | `Student\MySpaceController@index` | Estado actual + `hasTutor` |
| POST | `/student/support-request` | `Student\SupportRequestController@store` | Solicitar ayuda (requiere tutor) → emite `SupportRequestUpdated` |
| POST | `/student/support-request/{id}/messages` | `Student\SupportRequestController@sendMessage` | Enviar mensaje → emite `ChatMessageSent` + `StudentSentMessage` |
| POST | `/student/support-request/{id}/close` | `Student\SupportRequestController@close` | Cerrar chat → emite `SupportRequestUpdated` |

### SOP
| Método | URL | Controlador | Descripción |
|---|---|---|---|
| GET | `/sop/chat/{caseId?}` | `Sop\ChatController@index` | Lista conversaciones + activa (mensajes en `approved` y `closed`) |
| POST | `/sop/chat/{caseId}/messages` | `Sop\ChatController@sendMessage` | Enviar mensaje |
| POST | `/sop/chat/{caseId}/close` | `Sop\ChatController@close` | Cerrar chat → emite `SupportRequestUpdated` |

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
- Polling cada 5 s para recargar `chatRequests` y `sessionRequests`

---

## Calendario SOP — Display de sesiones rechazadas

Cuando un tutor rechaza una sesión (`EnsoAppointment.status = 'rejected'`):

- El calendario recibe `AppointmentUpdated` por WebSocket y llama a `router.reload({ only: ['days'] })` → los datos se actualizan sin recargar la página completa.
- El badge del evento usa el tema `warning` → fondo amarillo con icono `TriangleAlert`.
- Al hacer clic se abre el slide-over en **modo solo lectura**:
  - Banner amarillo: _"Sesión rechazada por el tutor"_
  - Subtexto: _"Rechazada por el tutor de: {nombre del tutor}"_
  - Campos deshabilitados; solo se puede eliminar la cita para reprogramarla.

El nombre del tutor se obtiene en `CalendarController` con eager loading `with(['attendees', 'student.tutors'])`.

---

## Restricciones del sistema: alumno sin tutor

| Contexto | Comportamiento |
|---|---|
| `Student/MySpace` — estado `none` | Muestra `NoTutorScreen`; no hay botón de solicitud |
| `POST /student/support-request` | `abort_unless(tutors()->exists(), 422)` — rechaza la petición |
| Creación de cita en calendario | Si el alumno no tiene tutor → `status = 'approved'` directamente |
| Actualización de cita en calendario | Idem: si se cambia el alumno a uno sin tutor → `status = 'approved'` |

---

## Modelos nuevos/modificados

| Modelo | Cambios relevantes |
|---|---|
| `EnsoSupportRequest` | Relación `latestMessage(): HasOne` con `latestOfMany('sent_at')` (corrige bug de eager loading) |
| `EnsoChatMessage` | Sin cambios |
| `EnsoAppointment` | añadidos `student()`, `sop()`, fillable |
| `EnsoUser` | añadidos `supportRequests()`, `activeSupportRequest()` |

## Eventos de broadcast

| Evento | Archivo |
|---|---|
| `ChatMessageSent` | `app/Events/ChatMessageSent.php` |
| `StudentSentMessage` | `app/Events/StudentSentMessage.php` |
| `SupportRequestUpdated` | `app/Events/SupportRequestUpdated.php` |
| `AppointmentUpdated` | `app/Events/AppointmentUpdated.php` |

---

## Controladores nuevos/modificados

| Controlador | Archivo |
|---|---|
| `Tutor\DashboardController` | `app/Http/Controllers/Tutor/DashboardController.php` |
| `Tutor\SupportRequestController` | `app/Http/Controllers/Tutor/SupportRequestController.php` |
| `Tutor\SessionController` | `app/Http/Controllers/Tutor/SessionController.php` |
| `Student\MySpaceController` | `app/Http/Controllers/Student/MySpaceController.php` |
| `Student\SupportRequestController` | `app/Http/Controllers/Student/SupportRequestController.php` |
| `Sop\ChatController` | `app/Http/Controllers/Sop/ChatController.php` |
| `Sop\CalendarController` | `app/Http/Controllers/Sop/CalendarController.php` |

---

## Notas de implementación

- Los mensajes de chat usan WebSockets via Laravel Reverb (canal `chat.{id}`).
- Las notificaciones de estado usan `sop.inbox` y `notifications.user.{id}`.
- `stopListening(event, handler)` recibe siempre la referencia específica del callback para no eliminar listeners de otros componentes que comparten el mismo canal (p.ej. `Header` y `Chat` ambos escuchan `sop.inbox`).
- `EnsoSupportRequest.latestMessage` usa `latestOfMany('sent_at')` — la relación `limit(1)` en eager loading no funciona por conversación, esta sí.
- Los mensajes de conversaciones `closed` se cargan de forma solo lectura tanto en `Sop/Chat` como en `Student/MySpace`.
- El panel derecho del chat SOP (`liveActive`) deriva el estado de la lista en estado local — si el alumno cierra el chat, el panel refleja "Cerrado" en segundos.
- Al entrar el SOP en una conversación `approved` por primera vez, se le asigna como `sop_id`.
- Para ejecutar en desarrollo: `php artisan migrate:fresh --seed`.
- Para activar WebSockets: `php artisan reverb:start` + `BROADCAST_CONNECTION=reverb` en `.env`.
