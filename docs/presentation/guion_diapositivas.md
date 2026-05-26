# Guión de Diapositivas — Ensō CRM
## Tribunal Técnico · Referencia visual slide a slide

> Documento complementario a [`20min_presentation.md`](20min_presentation.md).  
> Especifica el contenido visual exacto de cada slide: figuras, capturas, layout y texto en pantalla.  
> Las figuras están en [`figures/`](figures/).

---

## Mapa de slides por bloque

| Slide | Título | Bloque | Orador |
|-------|--------|--------|--------|
| 1 | Portada | 0 | Jan |
| 2 | El problema | 1 | Pablo |
| 3 | Los actores del sistema | 1 | Pablo |
| 4 | Stack tecnológico | 2 | Jan |
| 5 | Arquitectura Inertia.js | 2 | Jan |
| 6 | WebSockets — Laravel Reverb | 2 | Jan |
| 7 | Base de datos | 3 | Elia |
| 8 | RBAC — resolución de rol | 3 | Elia |
| 9 | Motor de juegos | 4 | Xavier |
| 10 | Play.tsx — el reproductor universal | 4 | Xavier |
| 11 | ensō-Insight — pipeline cognitivo | 5 | Alizon |
| 12 | ensō-Report — generación de informes | 5 | Alizon |
| 13 | DEMO | 6 | Jan |
| 14 | Infraestructura Docker | 7 | Elia |
| 14b | Documentación del proyecto (SDD) | 7 | Elia |
| 15 | Lo que hemos construido | 8 | Pablo |
| 16 | Lo que sabemos cómo hacer | 8 | Pablo |
| 17 | Cierre | — | Jan |

---

## SLIDE 1 — Portada
**Bloque 0 · Jan · ~1:00**

**Layout:** centrado vertical y horizontal, sin elementos decorativos.

**Visual:**
- Símbolo ensō (○) grande en `#5d44a6`, encima del título
- Título: **ensō CRM** en tipografía ligera
- Subtítulo: "Sistema de orientación psicopedagógica · Institut Monlau"
- Línea inferior: nombre del equipo (Jan, Pablo, Elia, Xavier, Alizon) · titulación · curso · fecha

**Fondo:** blanco o `#5d44a6` sólido.  
**Logotipo Monlau** en esquina inferior derecha si se dispone del asset.

---

## SLIDE 2 — El problema
**Bloque 1 · Pablo · ~1:30** *(primera mitad)*

**Layout:** dos columnas: izquierda ANTES, derecha EL GAP.

**Visual columna izquierda — "Antes de Ensō":**
Tres iconos grandes con etiqueta (no texto corrido):
- 📧 "Derivaciones por email o de palabra"
- 📊 "Seguimiento en hojas de cálculo"
- 🤷 "Tutores sin visibilidad alguna"

**Visual columna derecha — el gap:**
Un único bloque destacado (fondo `#fee2e2`, borde `#dc2626`):
> "Sin trazabilidad. Sin métricas. Sin canal formal."

**No poner texto adicional.** La columna derecha es el gancho — que la frase sola ocupe su mitad.

---

## SLIDE 3 — Los actores del sistema
**Bloque 1 · Pablo · ~1:30** *(segunda mitad)*

**Visual principal:**  
→ Figura [`figures/pres_overview.mmd`](figures/pres_overview.mmd) renderizada, ocupando el 85% del slide.

**Cómo señalarlo en directo:** el presentador recorre con el puntero:
1. Los dos métodos de autenticación (izquierda)
2. Los cinco roles (centro) — destacar que "Family" es el nuevo nombre del tutor legal
3. Los módulos principales (derecha) — señalar el nuevo nodo "Informe de grupo"
4. La infraestructura (abajo) — señalar que la IA ahora son dos módulos: Python + OpenAI

**Texto en slide:** solo el título en la parte superior — "Una sola plataforma, cinco roles, ocho módulos". Nada más.

---

## SLIDE 4 — Stack tecnológico
**Bloque 2 · Jan · ~2:30** *(apertura)*

**Layout:** grid 3×2 de tarjetas tecnología.

**Cada tarjeta tiene:**
- Logotipo o icono de la tecnología
- Nombre en negrita
- Una línea de justificación (~5 palabras)

| Tarjeta | Justificación |
|---------|--------------|
| **Laravel 12** | Ecosistema completo: ORM, eventos, colas, broadcasting |
| **React 19 + TypeScript** | Tipos estrictos, SPA sin duplicar backend |
| **Inertia.js 2.x** | Puente sin API REST separada |
| **PostgreSQL 16** | Relaciones complejas, JSONB para métricas |
| **Laravel Reverb** | WebSockets propios, sin Pusher cloud |
| **Docker Compose** | 7 contenedores, paridad dev/prod total |

**Visual de apoyo opcional:** flecha curva suave conectando Laravel → Inertia → React para indicar que son un stack unificado, no piezas sueltas.

---

## SLIDE 5 — Arquitectura Inertia.js
**Bloque 2 · Jan · ~2:30** *(segunda parte)*

**Visual principal:**  
→ Figura [`figures/inertia_request_flows.mmd`](figures/inertia_request_flows.mmd) renderizada, ocupando el 80% del slide.

**Leyenda de los tres flujos** (chips de color, fuera del diagrama):
- 🟦 Flujo A — Primera carga: HTML completo
- 🟧 Flujo B — Navegación SPA: JSON parcial (`X-Inertia: true`)
- 🟩 Flujo C — Acciones API: JSON puro

**Alternativa si el diagrama no es legible proyectado:** captura del Network tab del browser mostrando las tres peticiones con sus headers (`X-Inertia: true` visible en la segunda).

---

## SLIDE 6 — WebSockets — Laravel Reverb
**Bloque 2 · Jan · ~2:30** *(tercera parte)*

**Layout:** tabla simple de dos columnas.

**Visual — tabla de canales:**

| Canal | Suscriptores | Evento activo |
|-------|-------------|--------------|
| `private-sop.inbox` | SOP + Admin | `SupportRequestUpdated` |
| `private-notifications.user.{id}` | Usuario propietario | `AppointmentUpdated` · `AppointmentReferralUpdated` · `StudentSentMessage` · `CollectionAssigned` · `AdminRequestUpdated` |
| `private-chat.{id}` | SOP + Alumno del chat | `ChatMessageSent` |
| `private-admin.requests` | Admin | `AdminRequestReceived` |

**Debajo de la tabla:** un solo chip de código pequeño mostrando el evento más representativo:
```
SupportRequestUpdated → private-sop.inbox + notifications.user.{studentId} → Header.tsx
```

**Nota:** este slide no tiene figura Mermaid — la tabla es más rápida de leer en proyección que el diagrama completo de notificaciones, que se reserva para si hay pregunta del tribunal.

---

## SLIDE 7 — Base de datos
**Bloque 3 · Elia · ~2:00** *(primera mitad)*

**Visual principal:**  
→ Figura [`figures/pres_erd_simplified.mmd`](figures/pres_erd_simplified.mmd) renderizada.

**Destacar visualmente** (recuadro de color o flechas engordadas) la cadena del pipeline cognitivo:
```
enso_collections → enso_collections_games → enso_games_sessions
               → enso_game_metrics → enso_insights
```

**Leyenda mínima en esquina:**
- "28 tablas · prefijo `enso_` para separar del legacy"
- "SoftDeletes en todas las entidades críticas"

**Opcional:** captura pequeña lateral de un `\dt enso_*` en psql, mostrando que el listado es real.

---

## SLIDE 8 — RBAC — Resolución de rol
**Bloque 3 · Elia · ~2:00** *(segunda mitad)*

**Visual principal:**  
→ Figura [`figures/role_resolution_hierarchy.mmd`](figures/role_resolution_hierarchy.mmd) renderizada.

**Debajo del diagrama:** tabla de 5 filas, una por rol, con sus slugs representativos:

| Rol | Slug(s) clave |
|-----|--------------|
| Admin | `dashboard.admin` · `users.manage` · `roles.manage` |
| SOP | `dashboard.sop` · `support.manage` · `collections.manage` |
| Teacher | `dashboard.teacher` · `students.view` · `collections.view` |
| Alumno | `dashboard.student` · `exercises.play` · `chat.access` |
| Family | `dashboard.family` · `children.view` |

---

## SLIDE 9 — Motor de juegos
**Bloque 4 · Xavier · ~1:30** *(primera mitad)*

**Layout:** dos mitades horizontales.

**Mitad izquierda:**
- **Captura de pantalla** de la vista de catálogo de juegos (panel SOP o alumno)
- Debajo: chip con "21 juegos · 7 dominios cognitivos"

**Mitad derecha:** tabla vertical de los 7 dominios:
| Dominio |
|---------|
| Atención |
| Memoria |
| Planificación |
| Lenguaje |
| Visuoespacial |
| Musical |
| Multilingüe |

**Motores en pie de slide (pequeño):** Phaser · Three.js · Tone.js · Web Speech API

---

## SLIDE 10 — Play.tsx — El reproductor universal
**Bloque 4 · Xavier · ~1:30** *(segunda mitad)*

**Layout:** diagrama de flujo sencillo dibujado en el slide (no figura Mermaid — bastante simple para hacerlo con formas del editor de presentaciones).

```
Play.tsx
  ├── ¿slug en registry.tsx? ──→ SÍ → Componente React nativo
  │                                    └─→ onGameComplete({ numErrors, duration, detail })
  └──────────────────────────→ NO → iframe externo
                                     └─→ window.addEventListener('message', ...)
                                          └─→ mismo contrato de datos
```

**Debajo:** una línea de código representativa del contrato:
```typescript
onComplete({ numErrors: 3, duration: 42.1, detail: [...] })
```

---

## SLIDE 11 — ensō-Insight — Pipeline cognitivo
**Bloque 5 · Alizon · ~1:30** *(primera mitad)*

**Visual principal:** mini-diagrama de flujo vertical (dibujado en el editor de presentaciones o captura del diagrama técnico si existe):

```
🎮 Alumno completa juego
      ↓
📦 Laravel encola AnalyzeGameSession
      ↓
🐍 Microservicio Python (Pandas + Scikit-learn)
      ↓
📊 Métricas: omisiones, span, fatiga, orden...
      ↓
💬 Insight cualitativo (sin lenguaje clínico)
      ↓
💾 enso_insights → Ficha del alumno (SOP)
```

**Lateral o debajo:** chip de métricas por dominio:
- Atención: omisiones, comisiones, variabilidad, fatiga
- Memoria: span máximo, errores de orden, estabilidad

---

## SLIDE 12 — ensō-Report — Generación de informes
**Bloque 5 · Alizon · ~1:30** *(segunda mitad)*

**Layout:** dos mitades.

**Mitad izquierda — flujo técnico:**
```
ReportService::generate()
  → OpenAI gpt-4o-mini (openai-php/laravel)
  → Insights de Ensō·Insight + nombre del alumno
  → Texto pedagógico adaptado a la audiencia
  → DomPDF → PDF descargable

Audiencias:
  sop      → terminología técnica psicopedagógica
  teacher  → lenguaje educativo accesible
  family   → lenguaje sencillo, cálido, fortalezas primero

Modos:
  snapshot     → análisis más reciente
  comparative  → comparación dos últimos análisis
```

**Mitad derecha:**
- **Captura de pantalla** del informe del alumno en la vista SOP (con texto de insight visible, anonimizado si contiene datos reales)
- Si no hay captura: captura del modal `GenerateReportModal.tsx` mostrando la selección de audiencia

**Nota al pie:** "Contenedor `queue` · PDF almacenado en storage · descargable desde la ficha del alumno"

---

## SLIDE 13 — DEMO EN VIVO
**Bloque 6 · Jan · ~5:00**

**Slide visible brevemente antes de pasar al browser:**
- Fondo `#5d44a6`
- Texto centrado blanco: **DEMO**
- Subtítulo pequeño: "Pantalla completa del sistema"

**Inmediatamente después:** quitar el proyector del modo presentación y mostrar el browser directamente.

**Preparar en el browser antes de empezar** (ver checklist en `20min_presentation.md`):
- Pestaña 1: Dashboard SOP (login como SOP)
- Pestaña 2: Dashboard alumno (ventana incógnito)
- Pestaña 3: Dashboard familiar legal (segundo perfil de navegador)

**Si hay fallo técnico:** backup de 4 capturas estáticas en grid 2×2:
1. Dashboard SOP con badges de riesgo
2. Chat en tiempo real (mensajes visibles)
3. Notificación de cita con botones Aceptar/Rechazar
4. Colección de juegos vista alumno

---

## SLIDE 14 — Infraestructura Docker
**Bloque 7 · Elia · ~1:00**

**Visual principal:**  
→ Figura [`figures/docker_infrastructure.mmd`](figures/docker_infrastructure.mmd) renderizada.

**Debajo de la figura:** bloque de código mínimo:
```bash
docker compose up -d   # 7 contenedores activos en < 60 s
```

**Opcional:** captura de `docker compose ps` con los 7 servicios en estado `running` — da credibilidad inmediata.

**Pie de slide:** "Paridad total entre desarrollo local y producción"

---

## SLIDE 14b — Documentación del proyecto (SDD)
**Bloque 7 · Elia · ~1:00**

> *Esta slide se muestra justo después de la infraestructura Docker.*

**Layout:** árbol de carpetas centrado o captura del explorador del repositorio.

**Visual principal — estructura de la carpeta `docs/`:**
```
docs/
├── INDEX.md              ← punto de entrada, todas las secciones
├── technical/            ← arquitectura, BD, rutas, eventos, RBAC, juegos, n8n
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── ROUTING.md
│   ├── EVENTS.md
│   ├── ROLES_PERMISSIONS.md
│   ├── GAME_PLAY_FLOW.md
│   └── N8N.md
├── functional/           ← flujos por rol, guía SOP, contexto de negocio
│   ├── FLOWS.md
│   ├── SOP_GUIDE.md
│   ├── TUTOR_FLOW.md
│   └── CONTEXT.md
├── presentation/         ← guiones, preguntas, diapositivas, figuras Mermaid
├── figures/              ← diagramas Mermaid para la memoria académica
└── historic/             ← análisis preliminares (referencia histórica)
```

**Mensaje verbal de Elia:**
"Toda la documentación técnica y funcional del proyecto vive en la carpeta `docs/`. Está organizada en tres bloques: técnica para desarrolladores, funcional para los usuarios del sistema, y presentación. El fichero `docs/INDEX.md` es el mapa de todo el contenido."

"Para modificarlo: editas directamente el fichero Markdown correspondiente. Las figuras son diagramas Mermaid — texto plano, versionado con Git. Cualquier herramienta que renderice Mermaid —VS Code, GitHub, el propio Mermaid Live— los visualiza."

**Chips de contexto (pequeños, en pie de slide):**
- "37 documentos · ~6.000 líneas de documentación"
- "Figuras renderizables: ERD, flujos de autenticación, RBAC, Docker, notificaciones"
- "Actualizado al estado real del sistema en mayo 2026"

---

## SLIDE 15 — Lo que hemos construido
**Bloque 8 · Pablo · ~1:00** *(primera mitad)*

**Layout:** lista de 5 bullets con icono de check ✅ delante de cada uno.

```
✅  Centralización completa de la información del alumnado
✅  RBAC con sincronización dinámica Azure AD (resolución por grupo sistema + grupo AD)
✅  21 juegos cognitivos registrados con análisis automático de riesgo
✅  Chat supervisado con WebSockets en tiempo real
✅  Pipeline de IA: Ensō·Insight (Python) + Ensō·Report (OpenAI, 3 audiencias, PDF)
✅  Family Dashboard — tutor legal con visibilidad real de sus hijos
✅  Informes de grupo — SOP y docente con vista agregada por grupo/clase
```

**Fondo blanco.** Sin diagramas. El texto solo, legible desde lejos.

---

## SLIDE 16 — Lo que sabemos cómo hacer
**Bloque 8 · Pablo · ~1:00** *(segunda mitad)*

**Layout:** lista de 3 bullets con icono de cohete 🚀 delante de cada uno.

```
🚀  Multi-tenant SaaS — añadir tenant_id + middleware de subdominio
🚀  Integración Moodle / Alexia — correlacionar cognitivo y académico
🚀  LangChain + RAG — informes más precisos, menos alucinación
```

**Debajo (opcional):** línea en gris claro:
> "El diseño actual permite añadir estas capas sin reescribir el núcleo."

---

## SLIDE 17 — Cierre
**Cierre · Jan · ~0:30**

**Visual:**
- Símbolo ensō ○ centrado, grande, en `#5d44a6`
- Debajo: "Quedamos a disposición del tribunal."
- Pie (pequeño): URL del repositorio o QR code

**Fondo:** blanco o `#5d44a6` sólido — opción simétrica con el slide de portada.  
**Nada más.** El símbolo hace el cierre.

---

## Referencia rápida: figuras por slide

| Slide | Figura / recurso |
|-------|-----------------|
| 1 | Símbolo ensō (asset propio) |
| 2 | Iconos (sin figura técnica) |
| 3 | `figures/pres_overview.mmd` |
| 4 | Logos de tecnologías |
| 5 | `figures/inertia_request_flows.mmd` |
| 6 | Tabla de canales (sin figura Mermaid) |
| 7 | `figures/pres_erd_simplified.mmd` |
| 8 | `figures/role_resolution_hierarchy.mmd` |
| 9 | Captura catálogo de juegos + tabla dominios |
| 10 | Diagrama Play.tsx (dibujado en editor) |
| 11 | Diagrama pipeline cognitivo (dibujado en editor) |
| 12 | Captura informe SOP o modal `GenerateReportModal.tsx` |
| 13 | Slide "DEMO" + browser en directo |
| 14 | `figures/docker_infrastructure.mmd` |
| 14b | Árbol de carpetas `docs/` (dibujado en editor o captura del explorador) |
| 15 | Sin figura — bullets texto |
| 16 | Sin figura — bullets texto |
| 17 | Símbolo ensō |

**Figuras disponibles no asignadas a ningún slide principal:**
- `figures/authentication_dual_flow.mmd` — reservada para pregunta del tribunal sobre autenticación dual / flujo OAuth
- `figures/pres_notifications.mmd` — reservada para pregunta sobre canales WebSocket o notificaciones en tiempo real
- `figures/pres_communication.mmd` — reservada para pregunta sobre flujo de chat/citas/derivaciones

> Estas tres figuras pueden proyectarse durante la ronda de preguntas. Tenerlas accesibles en una carpeta rápida o en slides ocultos al final del deck.
