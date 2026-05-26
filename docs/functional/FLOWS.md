# FLOWS — Flujos de usuario de ensō CRM

Todos los flujos de negocio implementados. Para el esquema técnico de eventos asociados, ver `technical/EVENTS.md`.

---

## 1. Autenticación

### 1.1 Login Monlau (Azure AD)
1. Usuario accede a `/login` y hace clic en "Entrar con Microsoft"
2. Redirigido a Azure AD → Microsoft OAuth (Socialite)
3. Callback: upsert en `enso_users` (source='ad')
4. Microsoft Graph sincroniza grupos AD → `ad_groups` + `enso_user_ad_groups`
5. `activeRole()` resuelve rol activo → redirect a `/rol/dashboard`

### 1.2 Login local
1. Usuario accede a `/login`, introduce email + contraseña
2. Autenticación estándar Laravel → `enso_users` (source='local')
3. Redirect a `/rol/dashboard`

### 1.3 Activación de cuenta local
1. Admin crea usuario local → se genera `activation_token` (TTL 48h)
2. Backend llama a n8n via HTTP → n8n envía email de invitación
3. Usuario hace clic en el enlace → `GET /activate/{token}`
4. Usuario establece contraseña → `POST /activate/{token}`
5. `status` cambia a `active`, `email_verified_at` se rellena

---

## 2. Flujo de colecciones y juegos

### 2.1 SOP crea una colección
1. SOP accede a `/sop/collections/create`
2. Completa: nombre, descripción, fecha de entrega, tags, grupos, juegos (con risk_rules y XP)
3. `POST /sop/collections` → colección creada + grupos sincronizados
4. Broadcast `CollectionAssigned` a cada teacher de los grupos asignados
5. Teacher ve notificación en Header ("Nueva colección asignada")

### 2.2 SOP edita una colección
1. SOP accede a `/sop/collections/{id}/edit`
2. Modifica y guarda → `PUT /sop/collections/{id}`
3. Solo se notifica a teachers de **grupos nuevos** (diff con los anteriores)

### 2.3 Alumno juega
1. Dashboard alumno muestra juegos pendientes de sus colecciones asignadas
2. Alumno hace clic en un juego → `Play.tsx` abre
3. Si el slug está en `registry.tsx` → renderiza componente React nativo
4. Si no → carga iframe con postMessage fallback
5. Al terminar: `onGameComplete({ numErrors, duration, detail })` → `POST /student/game/{collectionGameId}/result`
6. Se crea `enso_games_sessions`; `RiskCalculatorService::compute()` evalúa riesgos (síncrono); `AnalyzeGameSession` se encola (asíncrono)
7. Dashboard refresca juegos pendientes

---

## 3. Chat SOP ↔ Alumno

### 3.1 Alumno solicita apoyo (menor con familiar)
1. Alumno accede a `/student/my-space`
2. Hace clic en "Pedir apoyo" → `POST /student/support-request`
3. `requested_by = 'student'`, `status = 'pending_family'`
4. Familiar ve la solicitud en su dashboard (polling cada 5s)
5. Familiar **aprueba** → `POST /family/chat-requests/{id}/approve`
6. `status = 'approved'` → broadcast `SupportRequestUpdated` al SOP
7. SOP ve nueva conversación en chat → comienza el diálogo

### 3.2 Alumno solicita apoyo (adulto sin tutor)
1. `POST /student/support-request`
2. `status = 'pending_sop'` (sin paso de tutor)  
   *(Nota: pending_sop para chat aún no implementado — se aprueba automáticamente si no hay tutor)*

### 3.3 SOP inicia chat
1. SOP en `/sop/chat` → panel "Nuevo chat"
2. Busca alumno con AsyncSelect (sin chat activo) → `GET /api/students/search-for-chat?q=...`
3. Selecciona y confirma → `POST /sop/chat/initiate`
4. `requested_by = 'sop'`, `status = 'approved'` (directo)

### 3.4 Tutor solicita chat para su alumno
1. Tutor en `/family/dashboard` → botón "Solicitar chat"
2. `POST /family/chat-requests` → `status = 'pending_sop'`
3. No pasa por aprobación del tutor (ya ES el tutor)

### 3.5 Teacher deriva alumno (Referral)
1. Teacher en `/teacher/my-class/students` → icono de derivación por alumno
2. SlideOver lateral: tipo (chat/cita/general), urgencia (normal/alta), motivo
3. `POST /teacher/referrals` → `enso_sop_referrals` creada
4. SOP ve la derivación en su Dashboard (tab "Derivaciones") y en `/sop/cases/referrals`
5. SOP resuelve (`POST /sop/referrals/{id}/resolve`) o desestima (`POST /sop/referrals/{id}/dismiss`)

### 3.6 Conversación activa
1. Alumno y SOP intercambian mensajes en tiempo real via `ChatMessageSent`
2. SOP puede cerrar → `POST /sop/chat/{id}/close` → `status = 'closed'`
3. Alumno puede cerrar → `POST /student/support-request/{id}/close`

---

## 4. Citas y calendario

### 4.1 SOP crea cita directamente
1. SOP en `/sop/calendar` → hace clic en día o botón "+"
2. SlideOver: título, fecha/hora inicio-fin, asistentes, online/presencial, ubicación/link
3. `POST /api/appointments` → lógica de aprobación automática:
   - Sin alumno asignado → `status = 'approved'`
   - Alumno mayor de edad → `status = 'approved'`
   - Alumno menor **con familiar** → `status = 'pending_family'`
   - Alumno menor **sin familiar** → error 422

### 4.2 Alumno solicita cita al SOP
1. Alumno en `/student/dashboard` → botón "Solicitar cita con orientación"
2. Formulario: título, fecha/hora inicio-fin
3. `POST /student/appointment-request`
   - Menor con familiar → `status = 'pending_family'` (familiar debe aprobar primero)
   - Adulto sin familiar → `status = 'pending_sop'` + broadcast `AppointmentRequested`
4. SOP recibe notificación en Header → botones **Aceptar** / **Rechazar** inline
5. Aceptar → `POST /sop/calendar/{id}/confirm` → `status = 'approved'`, `sop_id = auth()->id()`

### 4.3 Tutor solicita cita para su alumno
1. Tutor en `/family/dashboard` → "Solicitar cita"
2. Formulario: título, fecha, observaciones
3. `POST /family/sessions`
4. `status = 'pending_sop'` + broadcast `AppointmentRequested` al SOP
5. SOP confirma o rechaza desde el panel de notificaciones

### 4.4 Familiar aprueba/rechaza cita (pending_family)
1. Familiar ve solicitud en su dashboard (polling)
2. Aprueba → `POST /family/sessions/{id}/approve` → `status = 'approved'`
3. Rechaza → `POST /family/sessions/{id}/reject` → `status = 'rejected'`
4. Broadcast `AppointmentUpdated` al SOP

### 4.5 SOP edita o elimina una cita
1. SOP hace clic en evento del calendario
2. SlideOver de edición → `PUT /api/appointments/{id}`
3. Eliminar → `DELETE /api/appointments/{id}` (con confirmación toast)

---

## 5. Informe de alumno (SOP Tracking)

### 5.1 SOP ve el informe de un alumno
1. Desde `/sop/cases/students` → hace clic en alumno
2. Página `/sop/students/{id}/report` con 3 tabs:
   - **Trackings**: notas de seguimiento con adjuntos y privacidad
   - **Insights**: análisis IA (ensō·Insight)
   - **Sesiones de Juego**: historial con toggle de validez

### 5.2 Crear tracking
1. Botón "Nuevo seguimiento" → `/sop/students/{id}/report/trackings/create`
2. Redacta notas, adjunta PDF/imagen, marca privacidad
3. `POST /sop/students/{id}/report/trackings` → `enso_sop_tracking` creada

### 5.3 Editar tracking
1. Clic en lápiz del tracking → SlideOver de edición
2. Puede modificar notas, privacidad, añadir/eliminar archivos
3. `PUT /sop/students/{id}/report/trackings/{trackingId}`

### 5.4 Teacher ve el informe de su alumno
1. Desde `/teacher/my-class/students` → clic en alumno
2. Página `/teacher/students/{id}/report` — misma template, permisos reducidos:
   - Solo ve trackings con `is_private = false`
   - Puede crear trackings (marcados como author_id propio)
   - No puede ver sesiones de juego con validez toggleable

### 5.5 IA: ensō·Insight
1. SOP hace clic en "Generar insight" en la tab de Insights
2. `POST /api/students/{id}/analyze-insight` → dispara Job asíncrono
3. Job analiza métricas de sesiones → genera `EnsoInsight` via Anthropic API
4. Página recarga sección de insights

---

## 6. Gestión de usuarios (Admin)

### 6.1 Crear usuario local
1. Admin en `/admin/users/create`
2. Rellena: nombre, apellidos, email, teléfono, fecha de nacimiento, rol
3. `POST /admin/users` → crea `enso_users` con `status = 'pending'`
4. n8n envía email de activación

### 6.2 Reenviar invitación
1. Admin abre SlideOver del usuario → botón "Reenviar invitación"
2. `POST /api/users/{id}/resend-invitation` → nuevo token, nuevo email via n8n

### 6.3 Editar usuario
1. Admin abre SlideOver → modifica datos, rol, grupos, tutor/alumno asignados
2. `PUT /admin/users/{id}`

### 6.4 Gestión de grupos
- Crear: `/admin/groups/create`
- Editar (SlideOver): nombre, rol asignado, tutores, grupos AD vinculados, miembros
- `PUT /admin/groups/{id}` + `DELETE /admin/groups/{id}`

---

## 7. Flujo de edad y tutor legal

Regla crítica que condiciona varios flujos:

```
isMinor() = null     → Fecha de nacimiento desconocida → BLOQUEAR
isMinor() = true     + sin tutor → BLOQUEAR (no puede solicitar ni recibir citas)
isMinor() = true     + con familiar → pendiente aprobación del familiar (pending_family)
isMinor() = false    → Sin paso de tutor (directo o pending_sop si lo inicia alumno/tutor)
```

**Pantallas de bloqueo en MySpace:**
- `NoBirthdateScreen`: fecha de nacimiento no registrada → enlace al perfil
- `NoFamilyScreen`: menor sin familiar asignado → mensaje de contacto con el centro

**Resolución de birthdate:**
- Usuario AD: prioriza `users_data.birthdate` (Monlau). Si no tiene, usa `enso_users.birthdate`.
- Usuario local: usa `enso_users.birthdate` directamente.
- El campo es editable en `/profile` salvo que el usuario AD ya tenga birthdate en Monlau.

---

## 8. Solicitudes al administrador

1. SOP o teacher hace clic en el icono `?` del Header
2. SlideOver lateral (`AdminRequestForm`): tipo, asunto, cuerpo
3. `POST /api/admin-requests` → `EnsoAdminRequest` creada
4. Broadcast `AdminRequestReceived` → admin recibe notificación en Header
5. Broadcast `AdminRequestUpdated` → remitente recibe confirmación cuando admin resuelve/descarta
6. Admin gestiona desde `/admin/requests` o desde `AdminRequestsPanel` en su dashboard
