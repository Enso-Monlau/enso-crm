# Guión de Presentación — Ensō CRM
## Tribunal Técnico · Duración máxima: 20 minutos (incluida demo)

---

## REPARTO DE BLOQUES

| # | Orador | Duración | Contenido |
|---|--------|----------|-----------|
| 0 | Jan | 1:00 | Apertura y hook |
| 1 | Pablo | 1:30 | Problema + qué es Ensō + actores |
| 2 | Jan | 2:30 | Arquitectura y decisiones técnicas |
| 3 | Elia | 2:00 | Base de datos, integración legacy y seguridad |
| 4 | Xavier | 1:30 | Motor de juegos y colecciones |
| 5 | Alizon | 1:30 | IA y procesamiento asíncrono |
| 6 | Jan | 5:00 | **DEMO EN VIVO** |
| 7 | Elia | 1:00 | Infraestructura Docker |
| 8 | Pablo | 1:00 | Conclusiones y trabajo futuro |
| — | Jan | 0:30 | Cierre |

**Total estimado: ~17:30 · Margen: ~2:30 para imprevistos**

---

## BLOQUE 0 — APERTURA
**Tiempo:** ~1:00 | **Orador: Jan**

> *Arrancar sin presentaciones. La pregunta retórica engancha.*

"¿Cuántas herramientas usa el equipo de orientación de un colegio para hacer el seguimiento de un solo alumno?"

> *Pausa de 2 segundos. Dejar que la pregunta cale.*

"Hojas de cálculo, correos, plataformas separadas, notas en papel... y los juegos cognitivos, si los hay, ni siquiera están integrados. Nadie tiene una visión completa de ningún alumno."

"Somos Jan, Pablo, Elia, Alizon y Xavier. Construimos Ensō."

> *Mostrar slide con el logo. No hace falta más.*

---
**→ Transición:** "Pablo os explica qué es Ensō y el problema que resuelve."

---

## BLOQUE 1 — PROBLEMA Y SOLUCIÓN
**Tiempo:** ~1:30 | **Orador: Pablo**

> *Mostrar slide con los puntos del problema. No leerlos — comentarlos.*

**El problema:**
"Antes de Ensō, el equipo SOP de Monlau tenía la información del alumnado repartida entre distintas herramientas. No existía forma de correlacionar resultados cognitivos, notas de seguimiento y comunicaciones. Y la información sensible no estaba controlada por roles — cualquiera podía ver lo que no debía."

**La solución:**
"Ensō centraliza todo en un único sistema, organizado por cinco roles: administrador, SOP —orientación y psicología—, docente, alumno y familia —el tutor legal del menor."

> *Mostrar slide del diagrama de actores.*

"Cada rol tiene un panel propio y accede únicamente a lo que le corresponde. El SOP tiene la visión completa. El alumno ve su dashboard gamificado. La familia aprueba las interacciones de su hijo y puede ver sus sesiones de juego."

**El nombre:**
"Ensō viene del japonés 円相, el círculo zen. Totalidad y ciclo continuo. Todo en un único sistema — y el seguimiento del alumno avanza sin interrupciones a lo largo del tiempo."

---
**→ Transición:** "Jan os explica las decisiones técnicas que sostienen todo esto."

---

## BLOQUE 2 — ARQUITECTURA Y DECISIONES TÉCNICAS
**Tiempo:** ~2:30 | **Orador: Jan**

> *Mostrar slide del stack tecnológico.*

**Stack:**
- Backend: **Laravel 12 / PHP 8.4**
- Frontend: **React 19 + TypeScript**
- Puente: **Inertia.js 2.x**
- Base de datos: **PostgreSQL 16**
- WebSockets: **Laravel Reverb**
- Build: **Vite 7.x + Tailwind CSS v4**
- Infraestructura: **Docker Compose** (7 servicios)

---

**Decisión 1 — Arquitectura monolítica con Inertia.js**

> *Mostrar diagrama F.2 — Arquitectura monolítica.*

"La primera decisión importante: no tenemos API REST pública. Toda la comunicación entre cliente y servidor pasa por el mismo dominio de sesión, protegida por los middlewares de Laravel."

"Inertia actúa como puente. En la primera carga devuelve HTML completo con el bundle React. En navegaciones posteriores, solo envía un payload JSON con el nombre del componente y sus props tipados — sin regenerar HTML, sin perder estado de la aplicación."

"El resultado es una SPA sin los riesgos de exponer una API. Este es el Flujo A, B y C del diagrama."

---

**Decisión 2 — Laravel Reverb para WebSockets**

"Para el chat y las notificaciones en tiempo real elegimos Reverb, el servidor WebSocket nativo de Laravel. Corre en su propio contenedor en el puerto 8080."

"La clave: la autenticación de canal se ejecuta en cada suscripción. Un usuario no puede suscribirse a un canal que no le corresponde — lo veremos en la demo."

---
**→ Transición:** "Elia os explica cómo está estructurada la base de datos."

---

## BLOQUE 3 — BASE DE DATOS Y SEGURIDAD
**Tiempo:** ~2:00 | **Oradora: Elia**

> *Mostrar slide con diagrama ER simplificado o imagen del dbdiagram.*

**Integración con la base de datos legacy de Monlau:**

"Monlau ya tenía una base de datos institucional. No la sustituimos — la extendemos. Todas nuestras tablas llevan el prefijo `enso_` para separar claramente los dominios. Ensō nunca puede hacer INSERT o UPDATE en tablas sin ese prefijo."

"Reutilizamos tablas como `users`, `email`, `user_data` y `courses` solo en lectura. La integración es estructural, no de API."

---

**SoftDeletes en entidades críticas:**

"Ningún registro se elimina permanentemente desde la aplicación. Todas las entidades críticas — usuarios, sesiones, trackings, chats, citas — tienen un campo `deleted_at`. Esto garantiza trazabilidad completa y posibilidad de restauración."

---

**RBAC a tres niveles:**

> *Mostrar diagrama F.6 — RBAC.*

"El método `EnsoUser::activeRole()` evalúa tres niveles en orden descendente: asignación directa al usuario, asignación por grupo Ensō, y asignación por grupo de Azure AD. Si ninguno aplica, el rol por defecto es `student`."

"Esto permite que si el departamento TIC de Monlau mueve a alguien al grupo AD `Orientacio-SOP`, en el siguiente login obtiene el rol `sop` automáticamente. Sin intervención manual."

"Cada rol tiene un **grupo de sistema** asociado — cinco grupos protegidos que no pueden borrarse. Desde el panel admin, el nuevo componente `RoleMembersSlideOver` permite ver y gestionar quién pertenece a cada rol: miembros directos y grupos de Azure AD vinculados."

---

**Seguridad adicional:**

"Consultas parametrizadas con Eloquent — protección estructural contra SQL injection. Las respuestas Inertia solo exponen las props explícitamente definidas en el controlador — sin filtración accidental de datos sensibles."

---
**→ Transición:** "Xavier os explica el motor de juegos."

---

## BLOQUE 4 — MOTOR DE JUEGOS Y COLECCIONES
**Tiempo:** ~1:30 | **Orador: Xavier**

> *Mostrar slide del catálogo de juegos — captura de la vista SOP.*

"La plataforma integra **21 juegos cognitivos** en siete dominios: atención, memoria, planificación, lenguaje, visuoespacial, musical y multilingüe."

"Los motores gráficos son Phaser para juegos 2D, Three.js para entornos 3D, Tone.js para síntesis musical y la Web Speech API para reconocimiento de voz. Todo corre dentro del CRM — sin aplicaciones externas."

---

**El reproductor dual — Play.tsx:**

"El componente `Play.tsx` actúa como contenedor universal. Tiene dos modos excluyentes."

"Modo nativo: el slug del juego está registrado en `registry.tsx`, instanciamos el componente React correspondiente y el juego notifica su resultado invocando `onGameComplete({ numErrors, duration, detail })`."

"Modo iframe: para juegos externos, los cargamos en un iframe y escuchamos el resultado mediante `window.addEventListener('message')`. Los 21 juegos actuales funcionan en modo nativo. El modo iframe es el mecanismo de integración para el futuro."

---

**Colecciones:**

"El equipo SOP configura colecciones: agrupa juegos, define umbrales de riesgo en tres niveles — alto, medio y bajo — basados en errores y duración, y las asigna a grupos o alumnos individuales."

"El catálogo de juegos pendientes de cada alumno se calcula en tiempo real: diferencia entre juegos asignados a través de todos sus grupos y las sesiones ya completadas."

---
**→ Transición:** "Alizon tiene la parte de IA y procesamiento."

---

## BLOQUE 5 — IA Y PROCESAMIENTO ASÍNCRONO
**Tiempo:** ~1:30 | **Oradora: Alizon**

> *Mostrar diagrama F.9 — Pipeline cognitivo.*

"Dentro del CRM de Ensō desarrollamos dos módulos de inteligencia artificial que trabajan conjuntamente para aportar automatización, análisis cognitivo y apoyo al seguimiento psicopedagógico."

---

**Ensō-Insight — Microservicio Python:**

"El primero es Ensō-Insight — IA analítica, un microservicio desarrollado en Python, el lenguaje de referencia en ciencia de datos, especializado en análisis cognitivo."

"Funciona en dos fases. La primera es automática: cada vez que un alumno completa un juego, el sistema ejecuta un analyzer específico en segundo plano y genera un insight cognitivo en la ficha del alumno, sin interrumpir la experiencia del usuario."

"La fase más importante es la segunda, activada a demanda por el SOP: un analyzer general agrega las métricas de todos los juegos válidos y calcula indicadores longitudinales — slopes y coeficientes de variación — construyendo un perfil cognitivo completo que permite observar evolución real y no únicamente resultados aislados."

"Toda esa información queda centralizada dentro del CRM, generando un seguimiento continuo, organizado y basado en métricas objetivas."

---

**Ensō-Report — OpenAI + DomPDF:**

"El segundo módulo es Ensō-Report — IA generativa. Utiliza OpenAI con `gpt-4o-mini` para transformar los insights globales generados por Ensō-Insight en informes pedagógicos redactados en lenguaje natural — basados exclusivamente en los datos cognitivos procesados y analizados por Ensō-Insight, sin incluir los trackings cualitativos del orientador, que por su naturaleza sensible quedan fuera del modelo actual, a la espera de una integración RAG futura."

"Lo que hace especial a este módulo es la *selección de audiencia*: el SOP elige si el informe es para el equipo orientador —con terminología técnica psicopedagógica—, para el tutor docente —lenguaje educativo accesible—, o para la familia —lenguaje sencillo y cálido, destacando fortalezas primero."

"También hay dos modos: *snapshot* —el análisis más reciente— o *comparative* —la evolución entre los dos últimos insights globales del alumno. El informe se renderiza automáticamente en PDF y queda almacenado dentro del CRM para su descarga."

---
"En resumen, ambos módulos reducen carga administrativa, mejoran la trazabilidad cognitiva y permiten que el equipo SOP pueda enfocarse más en la intervención y menos en el procesamiento manual de información."

---
**→ Transición:** "Ahora lo mejor. Vamos a ver todo esto en vivo."

---

## BLOQUE 6 — DEMO EN VIVO
**Tiempo:** ~5:00 | **Conductor: Jan** · *todos atentos para añadir contexto*

> *Abrir el navegador. Pantalla en proyector.*

---

### 1. Login dual *(~30s)*
> *Mostrar pantalla de login.*

"Dos vías de acceso: OAuth con Microsoft 365 para el personal del centro, o credenciales locales para tutores externos. Hacemos login como SOP."

---

### 2. Dashboard SOP *(~45s)*
> *Login completado. Mostrar dashboard.*

"El SOP ve de un vistazo los casos activos con indicadores de riesgo — low, medium, high — calculados automáticamente por las reglas de la colección. También las próximas citas y las acciones rápidas."

"Fijáos en la campana de notificaciones — volveremos a ella."

---

### 3. Ficha del alumno *(~45s)*
> *Entrar en un alumno con sesiones registradas.*

"La ficha centraliza historial de sesiones de juego — con el toggle de validez que el SOP puede desactivar sin borrar el registro — y los trackings cualitativos del orientador."

"Los botones 'Analizar con Ensō-Insights' y 'Generar reporte' lanzan los jobs de IA en segundo plano desde aquí."

---

### 4. Colección con reglas de riesgo *(~30s)*
> *Ir a Colecciones → abrir formulario de edición.*

"Aquí el SOP configura los umbrales de riesgo por juego: tiempo desde X hasta Y segundos, errores de 0 a 2 para riesgo bajo, por encima activa riesgo medio o alto. Esto alimenta el `RiskCalculatorService` al guardar cada sesión."

---

### 5. Dashboard del alumno *(~30s)*
> *Cambiar a sesión de alumno en otra ventana/incógnito.*

"El alumno ve su dashboard gamificado: estado de ánimo de hoy con el MoodSelector, próximas citas y juegos pendientes. Interfaz completamente distinta al SOP — diseñada para no intimidar."

---

### 6. Family Dashboard *(~30s)*
> *Abrir la sesión de familiar en otra ventana.*

"El tutor legal tiene un panel completo en el módulo `/family/dashboard`. Puede ver las sesiones de juego recientes de sus hijos, las solicitudes de chat pendientes de aprobación y las citas con el SOP."

---

### 7. Chat en tiempo real *(~1:00)*
> *Desde la sesión del alumno: ir a Mi Espacio → solicitar chat.*

"El alumno solicita una sesión de apoyo psicológico."

> *Cambiar a sesión de familiar en otra ventana.*

"La familia recibe la solicitud en su dashboard y la aprueba."

> *Volver al dashboard del SOP.*

"Y aquí está — la campana se actualiza en tiempo real. Sin recargar la página. Esto es Reverb funcionando. El canal `private-sop.inbox` recibe el evento `SupportRequestUpdated`."

---

### 8. Calendario SOP *(~30s)*
> *Ir al calendario.*

"El calendario del SOP muestra citas y fechas límite de colecciones activas en la misma vista. Las citas con alumnos menores pasan por aprobación de la familia — el mismo flujo que el chat."

> *Volver a presentación.*

---
**→ Transición:** "Elia, la infraestructura."

---

## BLOQUE 7 — INFRAESTRUCTURA
**Tiempo:** ~1:00 | **Oradora: Elia**

> *Mostrar diagrama F.4 — Topología de red.*

"La infraestructura son **7 servicios Docker Compose** en una red interna compartida."

"Nginx actúa como proxy inverso frontal. PHP-FPM nunca se expone al exterior — solo Nginx puede acceder a él por FastCGI interno en el puerto 9000. Los WebSockets van directamente al contenedor Reverb en el 8080."

"El contenedor `queue` comparte la misma imagen que `app` pero su único propósito es `php artisan queue:work` — procesa los jobs de IA sin interferir con las peticiones HTTP. Los jobs llaman vía HTTP al microservicio `insight-service` en el puerto 8001 — un contenedor Python separado con Pandas y Scikit-learn."

"n8n gestiona el envío de emails de activación de forma completamente aislada. Las credenciales SMTP nunca tocan el código de la aplicación — solo viven en n8n."

"Paridad total entre desarrollo local y producción."

---
**→ Transición:** "Pablo, conclusiones."

---

## BLOQUE 8 — CONCLUSIONES Y TRABAJO FUTURO
**Tiempo:** ~1:00 | **Orador: Pablo**

**Objetivos alcanzados:**
- Centralización completa de la información del alumnado
- RBAC a tres niveles con sincronización dinámica Azure AD y grupos de sistema protegidos
- 22 juegos cognitivos integrados con análisis automático de riesgo
- Chat supervisado con WebSockets en tiempo real
- Pipeline de IA asíncrona — Ensō·Insight (Python) + Ensō·Report (OpenAI, 3 audiencias, PDF)
- Family Dashboard — el tutor legal tiene visibilidad real de sus hijos
- Informes de grupo — SOP y docente tienen vista agregada por grupo/clase

**Lo que no está pero sabemos cómo hacerlo:**
- **Multi-tenant SaaS** — añadir `tenant_id` y middleware de resolución por subdominio
- **Integración con Moodle y Alexia** via API pública y webhooks — correlacionar datos académicos con cognitivos
- **LangChain + LangGraph + RAG** para flujos cognitivos avanzados — informes más precisos, menos riesgo de alucinación del modelo

---
**→ Transición:** "Jan cierra."

---

## CIERRE
**Tiempo:** ~0:30 | **Orador: Jan**

"Ensō no diagnostica. Genera indicadores que apoyan al equipo profesional. Es una herramienta construida desde cero para las personas que trabajan con los alumnos cada día en Monlau."

"Quedamos a disposición del tribunal."

---

## TABLA DE TRANSICIONES

| De → A | Orador | Línea de transición |
|--------|--------|---------------------|
| 0 → 1 | Jan → Pablo | "Pablo os explica el contexto que motivó este proyecto." |
| 1 → 2 | Pablo → Jan | "Con ese contexto claro, explico las decisiones técnicas." |
| 2 → 3 | Jan → Elia | "Elia os explica cómo está estructurada la base de datos." |
| 3 → 4 | Elia → Xavier | "Xavier tiene la parte de juegos." |
| 4 → 5 | Xavier → Alizon | "Alizon, la IA." |
| 5 → 6 | Alizon → Jan | "Ahora lo mejor — vamos a verlo en vivo." |
| 6 → 7 | Jan → Elia | "Elia, la infraestructura." |
| 7 → 8 | Elia → Pablo | "Pablo, conclusiones." |
| 8 → cierre | Pablo → Jan | "Jan cierra." |

---

## RESUMEN DE TIMING

| Bloque | Min estimados |
|--------|---------------|
| 0 Apertura | 1:00 |
| 1 Problema + Ensō | 1:30 |
| 2 Arquitectura | 2:30 |
| 3 Base de datos | 2:00 |
| 4 Juegos | 1:30 |
| 5 IA | 1:30 |
| 6 **DEMO** | 5:00 |
| 7 Infraestructura | 1:00 |
| 8 Conclusiones | 1:00 |
| Cierre | 0:30 |
| **TOTAL** | **~17:30** |

*Margen de ~2:30 para pausas entre bloques, preguntas aclaratorias del tribunal o imprevistos técnicos en la demo.*

---

## CHECKLIST PRE-DEMO

- [ ] Docker Compose levantado (`make start`)
- [ ] Base de datos con seeders aplicados (`make migrate`)
- [ ] Sesión de SOP activa en ventana principal
- [ ] Sesión de alumno activa en ventana incógnito
- [ ] Sesión de **familiar** (`family@enso.local`) activa en segundo perfil de navegador
- [ ] El alumno de la sesión incógnito tiene al menos una sesión de juego registrada
- [ ] Reverb corriendo — verificar con `docker compose ps`
- [ ] `OPENAI_API_KEY` configurada en `.env` (necesaria para demo de Ensō·Report)
- [ ] `npm run dev` activo (o build de producción)
- [ ] Zoom/resolución del navegador al 100% para el proyector
