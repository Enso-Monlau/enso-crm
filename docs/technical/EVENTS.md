# EVENTS — Sistema de notificaciones en tiempo real

ensō usa **Laravel Reverb** (WebSocket nativo de Laravel) para broadcast de eventos. Todos los eventos implementan `ShouldBroadcastNow` (sincrónicos, sin cola).

---

## Canales privados

Definidos en `routes/channels.php`:

| Canal | Acceso | Uso |
|---|---|---|
| `notifications.user.{id}` | Solo el propio usuario | Notificaciones personales (citas, solicitudes) |
| `chat.{supportRequestId}` | SOP/admin + alumno dueño | Mensajes del chat de orientación |
| `sop.inbox` | SOP + admin | Cambios de estado en conversaciones |
| `sop.appointments` | SOP + admin | Nuevas solicitudes de cita pendientes |
| `admin.requests` | Solo admin | Nuevas solicitudes al administrador |

---

## Eventos

### `ChatMessageSent`
**Canal:** `chat.{supportRequestId}`  
**Evento broadcast:** `.ChatMessageSent`  
**Disparado por:** `Sop/ChatController::sendMessage()`, `Student/SupportRequestController::sendMessage()`

```json
{
  "message": {
    "id": "string",
    "senderId": "string",
    "senderName": "string",
    "senderRole": "sop | student",
    "content": "string",
    "sentAt": "string"
  }
}
```

**Receptor:** componente de chat en tiempo real (ambos lados).

---

### `StudentSentMessage`
**Canal:** `notifications.user.{family_id}`  
**Evento broadcast:** `.StudentSentMessage`  
**Disparado por:** `Student/SupportRequestController::sendMessage()` cuando hay familiar asignado

```json
{
  "studentName": "string"
}
```

**Receptor:** Header.tsx del tutor — muestra notificación "X ha enviado un mensaje".

---

### `SupportRequestUpdated`
**Canal:** `sop.inbox`  
**Evento broadcast:** `.SupportRequestUpdated`  
**Disparado por:** `Family/SupportRequestController::approve()`, `Family/SupportRequestController::reject()`

```json
{
  "conversation": {
    "id": "string",
    "studentName": "string",
    "status": "approved | rejected"
  },
  "familyName": "string | null"
}
```

**Receptor:** Header.tsx SOP/admin (notificación de chat aprobado/rechazado por tutor) + Chat.tsx SOP (actualiza lista de conversaciones).

---

### `AppointmentRequested`
**Canal:** `sop.appointments`  
**Evento broadcast:** `.AppointmentRequested`  
**Disparado por:**
- `Student/AppointmentController::store()` — adulto sin tutor solicita cita
- `Tutor/SessionController::store()` — tutor solicita cita para su alumno

```json
{
  "id": "string",
  "title": "string",
  "studentName": "string",
  "requestedBy": "student | tutor",
  "dateLabel": "string"
}
```

**Receptor:** Header.tsx SOP/admin — muestra notificación con botones **Aceptar** / **Rechazar** inline.

---

### `AppointmentUpdated`
**Canal:** `notifications.user.{sop_id}`  
**Evento broadcast:** `.AppointmentUpdated`  
**Disparado por:**
- `Family/SessionController::approve()` — familiar aprueba cita
- `Family/SessionController::reject()` — familiar rechaza cita
- `Sop/CalendarController::confirm()` — SOP confirma cita `pending_sop`
- `Sop/CalendarController::rejectRequest()` — SOP rechaza cita `pending_sop`

```json
{
  "id": "string",
  "title": "string",
  "status": "approved | rejected",
  "familyName": "string",
  "dateLabel": "string"
}
```

**Receptor:** Header.tsx — notificación "Sesión aprobada/rechazada por el tutor". Calendar.tsx — recarga la vista de días.

---

### `CollectionAssigned`
**Canal:** `notifications.user.{teacher_id}` (uno por teacher)  
**Evento broadcast:** `.CollectionAssigned`  
**Disparado por:**
- `Sop/CollectionsController::store()` — por cada teacher de los grupos asignados
- `Sop/CollectionsController::update()` — solo teachers de grupos **recién añadidos**

```json
{
  "id": "string",
  "name": "string",
  "dueDate": "string | null"
}
```

**Receptor:** Header.tsx del teacher — notificación "Nueva colección asignada".

---

### `AdminRequestReceived`
**Canal:** `admin.requests`  
**Evento broadcast:** `.AdminRequestReceived`  
**Disparado por:** `Api/AdminRequestsController::store()`

```json
{
  "id": "string",
  "type": "suggestion | create_user | modify_role | other",
  "subject": "string",
  "senderName": "string"
}
```

**Receptor:** Header.tsx del admin — notificación de nueva solicitud.

---

### `AdminRequestUpdated`
**Canal:** `notifications.user.{sender_id}`  
**Evento broadcast:** `.AdminRequestUpdated`  
**Disparado por:** `Api/AdminRequestsController::updateStatus()` (admin resuelve o descarta)

```json
{
  "id": "string",
  "status": "resolved | dismissed",
  "subject": "string"
}
```

**Receptor:** Header.tsx del SOP/teacher remitente — notificación "Solicitud aprobada/rechazada".

---

## Flujo completo de notificaciones por acción

| Acción | Evento emitido | Receptor |
|---|---|---|
| Alumno solicita chat | — (estado `pending_family`) | Familiar ve en su dashboard via polling |
| Tutor aprueba chat | `SupportRequestUpdated` | SOP: notificación + actualiza lista |
| Tutor rechaza chat | `SupportRequestUpdated` | SOP: notificación de rechazo |
| Alumno envía mensaje | `ChatMessageSent` + `StudentSentMessage` | SOP: chat live + Header tutor |
| SOP envía mensaje | `ChatMessageSent` | Alumno: chat live |
| Alumno solicita cita | `AppointmentRequested` | SOP: Header con botones Aceptar/Rechazar |
| Tutor solicita cita | `AppointmentRequested` | SOP: Header con botones Aceptar/Rechazar |
| SOP crea cita con menor | — (estado `pending_family`) | Familiar ve en dashboard via polling |
| Tutor aprueba cita | `AppointmentUpdated` | SOP: Header notificación |
| Tutor rechaza cita | `AppointmentUpdated` | SOP: Header notificación |
| SOP acepta cita (desde notif.) | — | Notif. eliminada del panel |
| SOP rechaza cita (desde notif.) | — | Notif. eliminada del panel |
| SOP asigna colección | `CollectionAssigned` | Teacher: Header notificación |
| SOP/Teacher envía solicitud admin | `AdminRequestReceived` | Admin: Header notificación |
| Admin resuelve/descarta solicitud | `AdminRequestUpdated` | SOP/Teacher remitente: Header notificación |

---

## Header.tsx — suscripciones por rol

```
Todos los roles autenticados:
  notifications.user.{userId} → .AppointmentUpdated

Family (Familiar):
  notifications.user.{userId} → .StudentSentMessage

Teacher:
  notifications.user.{userId} → .CollectionAssigned
                               → .AdminRequestUpdated

SOP / Admin:
  sop.inbox             → .SupportRequestUpdated
  sop.appointments      → .AppointmentRequested
  notifications.user.*  → .AdminRequestUpdated (SOP también recibe)

Admin:
  admin.requests        → .AdminRequestReceived
  notifications.user.*  → .AdminRequestUpdated
```

---

## Toast notifications (Sonner)

Cada acción del usuario muestra un toast de confirmación o error via `resources/js/lib/toast.ts`:

| Tipo | Color | Uso |
|---|---|---|
| `toast.success()` | Verde | Acción completada (guardado, aprobación) |
| `toast.error()` | Rojo | Error de validación o servidor |
| `toast.warning()` | Ámbar | Advertencia |
| `toast.info()` | Gris | Acción neutral (rechazar, cerrar) |
| `toast.confirmDelete()` | Neutro + botón rojo | Confirmación previa a eliminar |

Los toasts reemplazan completamente los `window.confirm()` y `window.alert()` del navegador.
