# ensō — Pendientes de implementación (final_gaps)

> **DOCUMENTO HISTÓRICO**: Este documento recoge los gaps de implementación identificados durante la revisión del TFG (2026-05-18). Algunos de estos elementos pueden haber sido implementados posteriormente. Para el estado actual del sistema, consultar `docs/ROLES.md` y el código fuente.

> Recopilación de funcionalidades proyectadas en la memoria técnica que aún no están
> completamente implementadas. Generado durante la revisión del TFG (2026-05-18).

---

## 1. Lógica de edad en chat y citas (5.4.1 / 5.4.2)

**Estado**: Pendiente de implementar

La matriz de acceso basada en edad y tutela debe aplicarse tanto en el chat de apoyo
psicológico como en la creación de citas del calendario SOP:

| Edad | Tutor | Chat | Cita |
|---|---|---|---|
| Menor (<18) | Sin tutor | ❌ Bloqueado (NoTutorScreen + 422) | ❌ No elegible como asistente |
| Menor (<18) | Con tutor | ✅ Requiere aprobación del tutor | ✅ Requiere aprobación del tutor |
| Adulto (≥18) | Sin tutor | ✅ Auto-aprobado (directo) | ✅ Auto-aprobado (directo) |
| Adulto (≥18) | Con tutor | ✅ Requiere aprobación del tutor | ✅ Requiere aprobación del tutor |

**Archivos a modificar**:
- `app/Http/Controllers/Student/SupportRequestController.php` — añadir comprobación de edad antes del `abort_unless`
- `app/Http/Controllers/Sop/CalendarController.php` — extender `studentHasTutor()` con `isMinor()` para bloquear o aprobar directamente
- `resources/js/Pages/Student/MySpace.tsx` — adaptar la UI de `NoTutorScreen` para distinguir los dos casos de bloqueo

---

## 2. SlideOver de citas actualizado (5.4.2)

**Estado**: En desarrollo (2026-05-18)

Nuevos campos en el modelo `EnsoAppointment` y en el SlideOver del calendario SOP:

- `location` (string nullable) — espacio físico o enlace de videollamada
- `observations` (text nullable) — notas previas del SOP sobre el propósito de la sesión
- `outlook_event_id` (string nullable) — ID o URL del evento de Outlook/Teams asociado; muestra acceso directo al evento cuando está relleno

**Archivos a modificar**:
- Migración: añadir columnas `location`, `observations`, `outlook_event_id` a `enso_appointments`
- `app/Http/Controllers/Sop/CalendarController.php` — incluir campos en `store()` y `update()`
- Componente SlideOver del calendario — añadir campos al formulario

---

## 3. Módulo de perfil de usuario (5.8)

**Estado**: Pendiente de implementar

Página accesible desde el menú de usuario en el header para todos los roles:

- Visualización de datos personales: nombre, email, rol activo, origen de cuenta (`local` / `ad`)
- Edición de nombre y teléfono para usuarios locales (`source='local'`)
- Formulario de cambio de contraseña exclusivo para usuarios locales (campo actual + nueva + confirmación)
- Datos de usuarios AD (`source='ad'`) en modo solo lectura (sincronizados desde Azure)

**Archivos a crear**:
- `app/Http/Controllers/ProfileController.php` — `show()`, `update()`, `updatePassword()`
- `resources/js/Pages/Profile.tsx`
- Rutas: `GET /profile`, `PATCH /api/profile`, `PATCH /api/profile/password`

---

## 4. Sop/Reports — Frontend de ensō·Report (5.5)

**Estado**: Ruta definida, controlador y frontend pendientes

El job `ensō·Report` está implementado en backend. Falta la página que lo dispara y muestra los informes generados.

**Archivos a crear/completar**:
- `app/Http/Controllers/Sop/ReportsController.php` — `index()`, endpoint para encolar el job
- `resources/js/Pages/Sop/Reports.tsx` — listado de informes generados + botón de solicitud

---

## 5. Tutor/Chat — Vista de lectura del chat (frontend)

**Estado**: Pendiente de implementar (gap conocido)

El tutor legal puede aprobar/rechazar chats pero no puede leer los mensajes intercambiados entre el alumno y el SOP una vez el chat está activo o cerrado.

**Archivos a crear**:
- `resources/js/Pages/Tutor/Chat.tsx` (o sección dentro de `Tutor/Dashboard.tsx`) — vista de solo lectura del historial de mensajes

---

## 6. Admin/Directory/Courses — Gestión de cursos

**Estado**: Pendiente de implementar (gap conocido)

No existe UI para gestionar los cursos y áreas formativas desde el panel de administración. Los cursos actualmente vienen del sistema Alexia del centro.

**Archivos a crear**:
- `app/Http/Controllers/Admin/CoursesController.php`
- `resources/js/Pages/Admin/Directory/Courses.tsx`
