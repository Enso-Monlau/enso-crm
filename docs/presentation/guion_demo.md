# Guión de Vídeos — Demo Ensō CRM
## Vídeos para grabación previa o demo en vivo

> Este documento describe qué vídeos grabar para el proyecto Ensō CRM.
> Cada vídeo es independiente y cubre un flujo completo desde el login.
> Los vídeos sirven tanto para la demo en vivo (backup ante fallos técnicos)
> como para la presentación al equipo SOP (`sop_presentation.md`).

---

## Criterios de grabación

- **Resolución**: 1920×1080 mínimo. Sin barra de bookmarks visible.
- **Zoom del navegador**: 100%. Fuente legible desde el proyector.
- **Datos**: usar los seeders de desarrollo (`php artisan db:seed --class=EnsoRichDataSeeder`). Anonimizar nombres reales si los hay.
- **Velocidad**: velocidad real de navegación — no acelerar ni ralentizar.
- **Sin audio** en los vídeos de backup. Los vídeos para la presentación SOP sí pueden tener narración.

---

## VÍDEO 1 — Login dual
**Duración aprox.:** 1:00  
**Ruta de inicio:** `/`

**Grabar:**
1. Pantalla de login inicial
2. Clic en «Entrar con Microsoft» → flujo OAuth completo → aterrizar en dashboard SOP
3. Volver a login → esta vez usar email + contraseña local (`family@enso.local`) → aterrizar en Family Dashboard

**Objetivo:** demostrar los dos flujos de autenticación en un solo vídeo.

---

## VÍDEO 2 — Dashboard SOP — vista general
**Duración aprox.:** 1:30  
**Login:** `sop@enso.local`

**Grabar:**
1. Login → dashboard SOP completo
2. Desplazarse por los casos activos — señalar los badges de riesgo (alto / medio / bajo)
3. Ver el panel de citas próximas
4. Tocar la campana de notificaciones — mostrar que está vacía o con notificaciones
5. Entrar en la ficha de un alumno con sesiones registradas

**Objetivo:** presentar el hub central del SOP.

---

## VÍDEO 3 — Ficha del alumno + análisis IA
**Duración aprox.:** 2:00  
**Login:** `sop@enso.local`

**Grabar:**
1. Ir a la ficha de un alumno con sesiones e insights
2. Recorrer el historial de sesiones de juego — señalar el toggle de validez
3. Ver los trackings cualitativos del SOP
4. Clic en «Analizar con Ensō·Insight» — mostrar la notificación de job encolado
5. Clic en «Generar informe» → abrir `GenerateReportModal` → seleccionar audiencia `sop` + modo `snapshot` → generar
6. Mostrar el PDF descargable resultante

**Objetivo:** demostrar el pipeline completo de IA — desde sesión de juego hasta PDF.

---

## VÍDEO 4 — Informe de grupo (SOP)
**Duración aprox.:** 1:00  
**Login:** `sop@enso.local`

**Grabar:**
1. Ir a Casos → Grupos
2. Entrar en un grupo con varios alumnos
3. Ver el informe de grupo: tabla con todos los miembros, niveles de riesgo, colecciones activas
4. Señalar el indicador `isMine` (alumnos que gestiona este SOP vs. los de otros orientadores del grupo)

**Objetivo:** mostrar la vista agregada por grupo, diferencial respecto al informe individual.

---

## VÍDEO 5 — Colecciones — crear y asignar
**Duración aprox.:** 1:30  
**Login:** `sop@enso.local`

**Grabar:**
1. Ir a Colecciones → lista de colecciones existentes
2. Abrir formulario de creación de nueva colección
3. Añadir 2-3 juegos con parámetros (duración, errores)
4. Configurar las reglas de riesgo: low / medium / high con umbrales de errores y tiempo
5. Asignar la colección a un grupo
6. Guardar y volver a la lista

**Objetivo:** mostrar la herramienta de intervención principal del SOP.

---

## VÍDEO 6 — Chat en tiempo real (flujo completo)
**Duración aprox.:** 2:00  
**Ventanas simultáneas:** SOP (principal) + Alumno (incógnito) + Family (segundo perfil)

**Grabar** *(editar como split-screen o pantalla completa con cambios de ventana)*:

1. **[Ventana alumno]** Login `student@enso.local` → Mi Espacio → crear solicitud de apoyo psicológico → enviar
2. **[Ventana family]** La familia recibe la solicitud pendiente → aprobarla
3. **[Ventana SOP]** La campana de notificaciones se actualiza en tiempo real — sin recargar la página
4. **[Ventana SOP]** Abrir el chat → escribir un mensaje
5. **[Ventana alumno]** El mensaje aparece en tiempo real en Mi Espacio

**Objetivo:** demostrar Reverb WebSockets + flujo de aprobación familiar en un vídeo.

---

## VÍDEO 7 — Family Dashboard
**Duración aprox.:** 1:00  
**Login:** `family@enso.local`

**Grabar:**
1. Login → Family Dashboard (`/family/dashboard`)
2. Ver la lista de hijos con su grupo y tipo de relación
3. Recorrer las sesiones de juego recientes del hijo
4. Ver las solicitudes de chat pendientes de aprobación
5. Aprobar o rechazar una solicitud de cita

**Objetivo:** demostrar que la familia tiene visibilidad real, no solo una pantalla de aprobación.

---

## VÍDEO 8 — Calendario SOP
**Duración aprox.:** 0:45  
**Login:** `sop@enso.local`

**Grabar:**
1. Ir al calendario del SOP
2. Vista mensual con citas y fechas límite de colecciones
3. Crear una nueva cita con un alumno (la petición queda en estado `pending_family`)
4. Mostrar que la cita aparece como pendiente hasta que la familia la apruebe

**Objetivo:** mostrar la integración calendario + flujo de aprobación.

---

## VÍDEO 9 — Dashboard del alumno (gamificado)
**Duración aprox.:** 1:30  
**Login:** `student@enso.local`

**Grabar:**
1. Login → dashboard del alumno
2. MoodSelector: registrar el estado de ánimo del día
3. Ver los juegos pendientes (catálogo de la colección asignada)
4. Iniciar un juego → jugar una partida completa (juego corto: p.ej. Go/No-Go)
5. Pantalla de resultado con XP ganada

**Objetivo:** mostrar la experiencia gamificada del alumno.

---

## VÍDEO 10 — Panel del profesor + Informe de clase
**Duración aprox.:** 1:30  
**Login:** `teacher@enso.local`

**Grabar:**
1. Login → dashboard del profesor
2. Sección «Mis clases» → ver lista de grupos asignados
3. Entrar en un grupo → ver el informe de clase (`ClassReportController`)
4. Tabla de alumnos con sus colecciones activas y niveles de riesgo
5. Entrar en la ficha de un alumno (acceso de lectura) — mostrar que no puede editar nada
6. Opcional: clic en «Derivar al SOP» desde la ficha del alumno

**Objetivo:** mostrar el rol del profesor como observador con contexto suficiente para coordinarse con el SOP.

---

## VÍDEO 11 — Panel de Admin + RoleMembersSlideOver
**Duración aprox.:** 1:30  
**Login:** `admin@enso.local`

**Grabar:**
1. Login → dashboard de administración
2. Directorio de usuarios — crear un nuevo usuario local → mostrar que queda en estado `pending`
3. Directorio de roles → abrir el rol `sop`
4. Abrir `RoleMembersSlideOver` → ver miembros directos y grupos AD vinculados
5. Añadir un usuario como miembro directo del rol
6. Sección de solicitudes → resolver una solicitud pendiente
7. (Opcional) Directorio de grupos → mostrar que los 5 grupos de sistema aparecen marcados y protegidos

**Objetivo:** mostrar la gestión del sistema desde el admin, incluyendo el nuevo componente de membresía de roles.

---

## VÍDEO 12 — Generación de informe con 3 audiencias
**Duración aprox.:** 1:30  
**Login:** `sop@enso.local`

> *Requiere que el alumno tenga insights globales generados por Ensō·Insight.*

**Grabar:**
1. Entrar en la ficha de un alumno con insights
2. Abrir `GenerateReportModal` → seleccionar audiencia `sop` + modo `snapshot` → generar → descargar PDF
3. Repetir con audiencia `family` — mostrar el cambio de tono en el PDF generado
4. (Opcional) Repetir con modo `comparative` — mostrar que compara dos análisis

**Objetivo:** demostrar que Ensō·Report adapta el mismo dato cognitivo a tres voces distintas — el diferencial de diseño del módulo.

---

## Resumen de vídeos

| # | Título | Login(s) | Duración aprox. |
|---|--------|---------|-----------------|
| 1 | Login dual | SOP + Family | 1:00 |
| 2 | Dashboard SOP — vista general | SOP | 1:30 |
| 3 | Ficha del alumno + análisis IA | SOP | 2:00 |
| 4 | Informe de grupo (SOP) | SOP | 1:00 |
| 5 | Colecciones — crear y asignar | SOP | 1:30 |
| 6 | Chat en tiempo real (flujo completo) | SOP + Alumno + Family | 2:00 |
| 7 | Family Dashboard | Family | 1:00 |
| 8 | Calendario SOP | SOP | 0:45 |
| 9 | Dashboard del alumno (gamificado) | Alumno | 1:30 |
| 10 | Panel del profesor + Informe de clase | Teacher | 1:30 |
| 11 | Panel de Admin + RoleMembersSlideOver | Admin | 1:30 |
| 12 | Generación de informe con 3 audiencias | SOP | 1:30 |

**Total grabación bruta estimada:** ~17 min · **Total con narración y transiciones:** ~25-30 min

---

## Prioridad para la presentación técnica (20 min)

Para el guión de 20 minutos, los vídeos de backup más importantes son:

| Prioridad | Vídeo | Justificación |
|-----------|-------|---------------|
| 🔴 Crítico | 6 — Chat en tiempo real | Punto más vistoso de la demo; falla si Reverb no está levantado |
| 🔴 Crítico | 3 — Ficha + IA | Demuestra el valor diferencial del sistema |
| 🟡 Importante | 2 — Dashboard SOP | Primer impacto — debe funcionar sí o sí |
| 🟡 Importante | 9 — Dashboard alumno | Contraste de roles que el tribunal espera ver |
| 🟢 Complementario | 7 — Family Dashboard | Nuevo módulo — refuerza el discurso de "roles completos" |
| 🟢 Complementario | 11 — Admin + Roles | Demuestra la gestión del sistema y el nuevo componente |
