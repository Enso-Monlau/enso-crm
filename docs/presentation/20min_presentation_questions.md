# Preguntas Posibles — Defensa Ensō CRM
## Ronda de preguntas: ~20 minutos · Tribunal técnico

> Formato: **Pregunta** → *Por qué la harían* → **Respuesta clave**

---

## 1. ARQUITECTURA Y DECISIONES TÉCNICAS

---

**¿Por qué Inertia.js en lugar de una SPA separada con API REST?**

*La harían porque es la decisión más inusual del stack — mezclar Laravel y React sin API es poco habitual.*

Inertia nos permite mantener la arquitectura cerrada: no exponemos ningún endpoint público. Toda comunicación está protegida por los middlewares de Laravel — autenticación, CSRF, RBAC — sin configuración adicional en el frontend. El principal trade-off es que la primera carga devuelve HTML completo en vez de solo JSON, pero las navegaciones posteriores son tan eficientes como una API: solo viajan el nombre del componente y sus props tipados.

---

**¿Por qué Laravel Reverb en vez de Pusher cloud o Socket.io?**

*Típica pregunta sobre build vs buy.*

Reverb corre en nuestro propio servidor. No dependemos de un servicio externo, no hay coste por mensajes y los datos nunca salen de la infraestructura propia. Esto es crítico en un entorno educativo con datos de menores. Además se integra nativamente con el sistema de broadcasting de Laravel — no hay capas intermedias.

---

**¿Por qué PostgreSQL y no MySQL?**

*Buscan justificación técnica, no solo "ya lo usaba Monlau".*

Tres razones: soporte nativo para `ILIKE` en búsquedas case-insensitive sin funciones extra, mejor robustez en entornos concurrentes con múltiples conexiones simultáneas, y la base de datos legacy de Monlau ya era PostgreSQL — la compatibilidad era un factor no negociable.

---

**¿Por qué un monolito y no microservicios?**

*Previsible en un tribunal técnico.*

El contexto es un equipo de cinco personas en un proyecto académico. Un monolito bien estructurado es más fácil de mantener, desplegar y depurar. La única excepción deliberada es Ensō-Insight en Python, porque requería Pandas, NumPy y Scikit-learn — librerías científicas que no tienen equivalente en PHP. Todo lo demás vive en el monolito Laravel.

---

**¿Qué pasa si la primera carga de Inertia es lenta porque el bundle de React es muy grande?**

*Pregunta técnica de rendimiento.*

El bundle lo sirve Nginx directamente desde assets estáticos compilados por Vite — no pasa por PHP. Además, Vite aplica code splitting automático por ruta. En producción, los assets se sirven con cabeceras de caché apropiadas. La carga inicial puede ser más pesada que una API pura, pero las navegaciones posteriores son equivalentes.

---

## 2. BASE DE DATOS

---

**¿Cómo funciona exactamente la integración con la base de datos de Monlau?**

*Quieren saber si realmente entendéis el acoplamiento.*

Laravel está configurado con la misma conexión PostgreSQL que usa Monlau. Los modelos que acceden a tablas legacy especifican el nombre de tabla explícitamente (`protected $table = 'users'`). Ensō nunca hace INSERT o UPDATE en esas tablas — solo SELECT. Las tablas propias llevan el prefijo `enso_`. Es acoplamiento estructural, no de API — un cambio en el esquema de Monlau podría romper queries de Ensō, lo que identificamos como limitación.

---

**¿Por qué SoftDeletes en vez de borrado real? ¿No llena la base de datos de basura?**

*Pueden confrontar la decisión.*

En un entorno educativo con datos de menores, la trazabilidad es un requisito implícito de seguridad. Si accidentalmente se "borra" un alumno, sus sesiones de juego, trackings y chats deben seguir existiendo para auditoría. El coste en espacio de disco es mínimo comparado con el riesgo de pérdida irreversible de información. Eloquent filtra los registros con `deleted_at` automáticamente en todas las queries.

---

**¿Cómo evitáis el problema N+1 en las queries?**

*Pregunta clásica de rendimiento con ORMs.*

Eager loading con `with()` de Eloquent en los controladores. El caso más representativo es `LoadsStudentReport` — un trait compartido entre los tres controladores que acceden a la ficha del alumno. Centraliza la carga de datos con todas las relaciones necesarias cargadas de una sola vez.

---

**¿Cómo están ordenadas las migraciones?**

*Detalle de implementación que podrían preguntar.*

Por nivel de dependencia. El nivel 1 son tablas completamente independientes. El nivel 2 son tablas que dependen de las del nivel 1, y así sucesivamente. Esto garantiza que las foreign keys siempre apuntan a tablas ya existentes al ejecutar `php artisan migrate`.

---

## 3. RBAC Y AUTORIZACIÓN

---

**Explicad en detalle cómo funciona la resolución del rol activo.**

*La pregunta más probable sobre RBAC — es un sistema custom y el tribunal querrá entenderlo.*

`EnsoUser::activeRole()` evalúa tres niveles en orden descendente:
1. Asignación directa en `enso_roles_assignations` para ese `enso_user_id`
2. Algún grupo Ensō al que pertenece el usuario tiene un rol asignado colectivamente en `enso_roles_group_assignations`
3. Algún grupo de Azure AD del usuario está vinculado a un rol en `enso_roles_ad_group_assignations`

Si ninguno produce resultado, el fallback es `student`. La sincronización con Azure AD ocurre en cada login OAuth — el sistema actualiza los grupos AD del usuario y recalcula su membresía en grupos Ensō.

---

**¿Qué diferencia hay entre `CheckEnsoRole` y `CheckEnsoSlug`?**

*Quieren saber si el RBAC es superficial o granular.*

`CheckEnsoRole` verifica el rol genérico del usuario (ej: `role:sop`). `CheckEnsoSlug` verifica el permiso granular específico asignado a ese rol (ej: `slug:support.manage`). Se aplican en cadena. Un docente puede tener acceso de lectura a fichas de alumnos (`students.view`) pero no puede gestionar el apoyo psicológico (`support.manage`) aunque comparta algunas rutas con el SOP.

---

**¿Cómo impedís que un alumno acceda a datos de otro alumno?**

*Aislamiento horizontal — pregunta de seguridad.*

A nivel de controlador, todas las queries filtran por `student_id = Auth::id()` o verifican que el alumno pertenece a los grupos del rol autenticado. No es solo middleware de ruta — es filtrado explícito en cada query. Los endpoints `/api/*` aplican los mismos middlewares que las rutas Inertia.

---

**¿Qué pasa si alguien modifica el payload Inertia desde el navegador?**

*Buscan saber si la seguridad depende del frontend.*

El frontend nunca es la fuente de verdad. Los props que Inertia envía al componente React son solo para renderizado. Cualquier acción que modifique datos hace una petición POST/PUT/PATCH al servidor, donde los middlewares de autenticación y autorización se ejecutan independientemente de lo que venga del cliente.

---

## 4. WEBSOCKETS Y TIEMPO REAL

---

**¿Cómo funciona la autenticación de los canales privados en Reverb?**

*La harían porque es la parte menos obvia de la arquitectura WebSocket.*

En `routes/channels.php`, cada canal privado tiene una closure de autorización. Cuando el cliente React intenta suscribirse a un canal, Laravel Echo hace una petición HTTP a `/broadcasting/auth` que ejecuta esa closure con el usuario autenticado. Por ejemplo, `private-chat.{id}` verifica que el `Auth::id()` es el SOP asignado a esa solicitud, el admin, o el alumno propietario. Si no pasa la closure, la suscripción se rechaza silenciosamente.

---

**¿Qué pasa si Reverb se cae durante una sesión de chat activa?**

*Escenario de fallo — buscan madurez técnica.*

Laravel Echo tiene reconexión automática configurada. Los mensajes ya enviados están persistidos en `enso_chat_messages` en la base de datos — no se pierden. Al reconectar, el frontend recarga el historial. Las notificaciones efímeras de la sesión se pierden, pero el chat en sí mantiene toda su historia.

---

**¿Por qué las notificaciones son efímeras y no se persisten en base de datos?**

*Pueden cuestionar la decisión de diseño.*

Decisión deliberada: las notificaciones son contextuales a la sesión activa. La información real ya está persistida — el estado de la cita, el estado de la solicitud de chat, el mensaje en sí. Persistir notificaciones añadiría complejidad de gestión de "leídas/no leídas" sin valor adicional, dado que el usuario puede consultar directamente el dato actualizado. Para v2 podría tener sentido, pero en esta versión prioriza simpleza.

---

**¿Cómo garantizáis que un evento WebSocket llegue solo al destinatario correcto?**

*Seguridad del broadcasting.*

Cada evento se emite a un canal privado específico. `SupportRequestUpdated` emite simultáneamente a `private-sop.inbox` y a `private-notifications.user.{studentId}`. Solo el SOP puede suscribirse al primer canal y solo el alumno propietario puede suscribirse al segundo — garantizado por las closures de autorización de canal en `routes/channels.php`.

---

## 5. JUEGOS COGNITIVOS

---

**¿Cómo impedís que un alumno envíe resultados falsos para un juego?**

*Pregunta de seguridad sobre el endpoint de guardado.*

El endpoint `POST /student/game/{collectionGameId}/result` está protegido por autenticación. El `collection_game_id` se valida contra las colecciones asignadas al alumno autenticado — no puede enviar resultados para juegos que no tiene asignados. El `student_id` se toma de `Auth::id()`, no del payload.

---

**¿Qué pasa si el alumno cierra el navegador a mitad de un juego?**

*Caso borde del flujo de sesión.*

La sesión no se registra. El registro en `enso_game_sessions` solo ocurre cuando `Play.tsx` recibe el evento `onGameComplete` o el `postMessage` del iframe. Si el navegador se cierra antes, no hay registro — el juego sigue apareciendo como pendiente en el dashboard del alumno.

---

**¿Por qué elegisteis Three.js para algunos juegos y Phaser para otros?**

*Xavier y Pablo deberían tener esta respuesta.*

Phaser para juegos 2D clásicos — tiene un loop de juego optimizado y gestión de escenas. Three.js para los que requieren renderizado 3D — Torre de Hanoi, Búsqueda Visual. Tone.js para síntesis y análisis musical. Cada tecnología se eligió según las necesidades específicas del dominio cognitivo que cubre el juego.

---

**¿Cómo funciona el modo iframe de Play.tsx y cuándo se usaría?**

*Detalles del reproductor dual.*

Cuando el slug del juego no está registrado en `registry.tsx`, Play.tsx lo carga en un iframe usando el `path` definido en `enso_games`. El componente escucha mensajes via `window.addEventListener('message')` esperando el payload `{ type: 'enso:game:result', numErrors, duration }`. Permite integrar aplicaciones externas sin modificar el CRM — por ejemplo, juegos desarrollados por terceros en el futuro.

---

## 6. INTELIGENCIA ARTIFICIAL

---

**¿Cómo se comunica Laravel con el microservicio Python de Ensō-Insight?**

*Pregunta técnica de integración de servicios.*

HTTP interno. El job de Laravel Queue (`AnalyzeGameSession`) hace una petición HTTP POST al contenedor `insight-service` en la red interna de Docker usando el nombre del servicio como hostname. El microservicio devuelve las métricas calculadas en JSON, y el job las persiste en `enso_game_metrics` y `enso_insights`.

---

**¿Qué modelo de IA usa Ensō-Report? ¿Cómo lo configurasteis?**

*Quieren saber si entendéis lo que usáis.*

Usamos la API de OpenAI directamente, con el paquete `openai-php/laravel` y el modelo `gpt-4o-mini`. El `ReportService` construye el prompt dinámicamente en función de dos parámetros: el modo (`snapshot` para el análisis más reciente, `comparative` para comparar los dos últimos) y la audiencia (`sop`, `teacher`, `family`). Cada audiencia tiene instrucciones de sistema distintas — el informe para SOP usa terminología psicopedagógica técnica, el de familia usa lenguaje sencillo y destaca fortalezas primero. El texto generado pasa a DomPDF para producir el PDF final.

---

**¿Cómo evitáis que el modelo de IA genere información que no existe — alucinaciones?**

*Pregunta crítica sobre fiabilidad en contexto educativo.*

Los prompts incluyen explícitamente los datos reales del alumno: métricas de `enso_game_metrics`, insights de `enso_insights`, notas del SOP. El modelo sintetiza información existente, no genera datos desde cero. Es una limitación reconocida del sistema actual — la incorporación de RAG (Retrieval-Augmented Generation) está identificada como trabajo futuro precisamente para reducir este riesgo y garantizar que el modelo solo acceda a información verificada del historial real.

---

**¿Qué pasa si el microservicio Ensō-Insight no está disponible cuando se encola el job?**

*Escenario de fallo en la integración Python.*

El job de Laravel Queue gestiona el error. Si la petición HTTP al microservicio falla, el job se marca como fallido y puede ser reintentado — `--tries=3` está configurado en el worker de la demo. Los datos de la sesión de juego ya están guardados en `enso_game_sessions` — no se pierden. El análisis simplemente se retrasa hasta que Insight esté disponible.

---

## 7. SEGURIDAD

---

**¿Cumplís con el RGPD?**

*Trampa clásica — no se puede responder con un sí rotundo en un proyecto académico.*

Hemos implementado las medidas técnicas que el RGPD requiere: aislamiento de datos por rol, SoftDeletes para trazabilidad, autenticación fuerte, y minimización de datos almacenados. El cumplimiento legal completo — registro de actividades de tratamiento, base legal explícita, gestión de derechos de acceso y supresión — requiere una auditoría jurídica que está fuera del alcance de este proyecto académico, pero está identificado como requisito previo al despliegue en producción real.

---

**¿Cómo gestionáis el token de activación para usuarios locales?**

*Detalle de implementación de seguridad.*

`Str::random(64)` con unicidad garantizada por restricción `UNIQUE` en base de datos. TTL de 48 horas con campo `activation_expires_at`. El token se elimina de la base de datos inmediatamente después del primer uso — es de un solo uso. Las rutas de activación (`/activate/{token}`) están bajo el middleware `guest` — un usuario ya autenticado no puede acceder a ellas.

---

**¿Qué pasa si Azure AD está caído?**

*Resiliencia ante fallos externos.*

Los usuarios locales — tutores, psicólogas externas — pueden seguir accediendo con credenciales propias. Los usuarios internos — docentes, alumnos, SOP — dependen de Azure AD para autenticarse y no tienen mecanismo de fallback en la versión actual. Es una limitación conocida y documentada.

---

**¿Por qué las credenciales SMTP no están en el `.env` de Laravel?**

*Buena práctica de seguridad.*

Porque en el `.env` de Laravel están disponibles para el código de la aplicación. Si hay una vulnerabilidad de exposición de variables de entorno, las credenciales SMTP quedarían expuestas. En cambio, n8n las gestiona internamente en su propio contenedor — el único punto de contacto entre Laravel y n8n es un webhook HTTP con el payload `{ email, name, activation_url }`.

---

## 8. PROYECTO Y EQUIPO

---

**¿Qué diferencia hay entre Ensō-Insight y Ensō-Report?**

*La pregunta más probable sobre el módulo de IA — son dos módulos distintos con responsabilidades diferentes.*

Ensō-Insight es el microservicio Python que analiza los datos de sesiones de juego. Funciona en dos niveles: el cognitivo, que se ejecuta automáticamente vía el job AnalyzeGameSession cada vez que un alumno completa un juego — calcula métricas objetivas (omisiones, span, fatiga, velocidad de procesamiento) y genera un insight cualitativo sin lenguaje clínico, determinista y por sesión; y el global, que el SOP activa a demanda desde la ficha del alumno — el controlador llama directamente al microservicio, que agrega las métricas de todos los juegos válidos del alumno y produce un resumen del perfil cognitivo completo.

Ensō-Report toma esos insights ya procesados y genera un informe narrativo en lenguaje natural usando OpenAI. No analiza sesiones — sintetiza y adapta el texto para una audiencia específica. También se lanza a demanda desde la ficha del alumno con el botón 'Generar reporte' — el controlador gestiona la llamada a OpenAI y la generación del PDF con DomPDF. Es el paso de "métricas calculadas" a "texto que puede leer un familiar".

---

**¿Qué hace el Family Dashboard que no hacía el panel de tutor anterior?**

*Pregunta directa sobre el nuevo módulo.*

El módulo `Family` (anteriormente `Tutor`) fue completamente reescrito. Ahora la familia puede: ver el historial de sesiones de juego recientes de sus hijos con los resultados, gestionar solicitudes de chat pendientes de aprobación, aprobar o rechazar citas con el SOP, y ver derivaciones de cita pendientes. El panel anterior solo mostraba solicitudes de aprobación — la nueva versión da visibilidad real sobre la actividad del hijo en la plataforma.

---

**¿Cuál fue el mayor desafío técnico?**

*Cada miembro debería tener su propia respuesta.*

- **Jan**: Integrar los canales privados de Reverb con la gestión de estado reactivo del chat en React. La autorización de canal tiene que ocurrir en el servidor, pero el cliente necesita saber el resultado para actualizar la UI de forma coherente.
- **Elia**: Diseñar el modelo de datos para que las queries sobre tablas legacy y tablas `enso_` fueran eficientes sin introducir acoplamiento bidireccional. Y el refactor del módulo `Tutor` → `Family` sin romper los flujos de aprobación existentes.
- **Alizon**: Diseñar el sistema de prompts de Ensō-Report para tres audiencias distintas — encontrar el tono correcto para cada una, especialmente el equilibrio entre rigor técnico para el SOP y calidez para la familia.
- **Xavier**: Conseguir que el reproductor dual `Play.tsx` presentara una interfaz uniforme independientemente de si el juego usa React nativo, Three.js, Tone.js o Web Speech API.
- **Pablo**: El balance entre la experiencia gamificada del alumno y la integración transparente con el sistema de colecciones y registro de sesiones.

---

**¿Qué cambiaríais si empezarais de nuevo?**

*Buscan madurez y autocrítica.*

Implementaríamos RAG desde el principio para Ensō-Report — la arquitectura actual funciona, pero es más frágil ante historiales muy largos. También añadiríamos tests de integración desde el inicio: los seeders permiten recrear el estado para pruebas manuales, pero no sustituyen a una suite automatizada.

---

**¿Por qué no hay tests automatizados?**

*Limitación real — no mentir.*

Por restricciones de tiempo en el contexto académico. La validación se hizo manualmente con datos reales del equipo SOP de Monlau. Los seeders permiten recrear el entorno de test en cualquier momento. En un entorno de producción real los tests serían obligatorios — especialmente para el sistema RBAC y el flujo de autorización de canales WebSocket.

---

**¿Cómo escalaría Ensō a múltiples centros educativos?**

*La pregunta de trabajo futuro más probable.*

Arquitectura multi-tenant: añadir `tenant_id` a todas las tablas `enso_` y un middleware de resolución de tenant, probablemente basado en subdominio (`monlau.enso.app`, `altresescola.enso.app`). La infraestructura Docker ya está preparada para escalar horizontalmente los servicios stateless — app, queue, reverb. PostgreSQL necesitaría particionado por tenant para volúmenes grandes.

---

**¿Cómo sincronizáis los datos si Alexia o la base de datos de Monlau cambia su estructura?**

*Trampa sobre el acoplamiento con legacy.*

Es un riesgo real y una limitación documentada. La integración actual es de lectura directa sobre la misma base de datos — si Alexia cambia su esquema, las queries de Ensō podrían romperse. La integración futura a través de una API pública y webhooks — identificada como trabajo futuro — resolvería este acoplamiento estructural.

---

**¿Por qué el chat del alumno requiere aprobación del tutor pero los juegos no?**

*Pregunta pedagógica y de diseño.*

Los juegos son actividades asignadas por el equipo profesional del centro — el SOP o el docente los configuran y asignan. La supervisión ya está implícita en la asignación. El chat, en cambio, implica comunicación directa entre un menor y un orientador fuera del aula — algo que legalmente requiere conocimiento y consentimiento del responsable legal del menor.

---

**¿Ensō está en uso real en Monlau ahora mismo?**

*Pregunta sobre el impacto real.*

El sistema ha sido validado con el equipo SOP de Monlau usando la estructura real de la base de datos del centro. El despliegue en producción definitivo está pendiente de la validación pedagógica final con el equipo y del proceso de revisión institucional previo a usar datos reales de alumnos.

---

## PREGUNTAS BREVES — RESPUESTA EN 10 SEGUNDOS

| Pregunta | Respuesta |
|----------|-----------|
| ¿Cuántas tablas tiene la base de datos de Ensō? | Las propias con prefijo `enso_` más las legacy de Monlau que consultamos en lectura |
| ¿Cuántos contenedores Docker hay? | 7: nginx, app, postgres, reverb, queue, n8n, insight-service |
| ¿Qué puerto usa Reverb? | 8080 |
| ¿Qué es un slug en vuestro RBAC? | Un permiso granular asignado a un rol (ej: `support.manage`, `users.manage`) |
| ¿Cuántos roles hay? | 5: admin, sop, teacher, student, family |
| ¿Qué es `LoadsStudentReport`? | Un trait de Laravel compartido entre los controladores que acceden a la ficha del alumno, para no duplicar lógica de carga de datos |
| ¿Qué es `LoadsGroupReport`? | Un trait compartido entre `GroupReportController` (SOP) y `ClassReportController` (Teacher) para mostrar el informe agregado de un grupo sin duplicar lógica |
| ¿Qué hace `syncWithoutDetaching()`? | Sincroniza la membresía en grupos Ensō preservando asignaciones manuales previas — solo añade o elimina las que han cambiado en Azure AD |
| ¿Cuántos juegos cognitivos hay? | 22, en 7 dominios cognitivos |
| ¿Qué es `RiskCalculatorService`? | El servicio que evalúa las `risk_rules` de la colección al guardar cada sesión de juego y actualiza el nivel de riesgo del alumno |
| ¿Qué modelo usa Ensō-Report? | `gpt-4o-mini` de OpenAI, con el paquete `openai-php/laravel` |
| ¿Qué es un grupo de sistema? | Uno de los 5 grupos protegidos (`is_system=true`) que respaldan a cada rol — no se pueden borrar desde la UI; se gestionan desde `RoleMembersSlideOver` en el panel Admin |
