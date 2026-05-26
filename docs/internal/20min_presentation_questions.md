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

`EnsoUser::activeRole()` evalúa dos niveles en orden descendente:
1. Si el usuario pertenece a algún grupo Ensō de sistema (`is_system = true`) con rol asignado en `enso_role_group_assignations` — los grupos ordinarios son organizacionales y no otorgan roles.
2. Si algún grupo de Azure AD del usuario está vinculado a un rol en `enso_role_ad_group_assignations`.

Si ninguno produce resultado, el fallback es `student` (recuperado de `enso_roles` por nombre). La sincronización con Azure AD ocurre en cada login OAuth — `AzureGroupService` actualiza los grupos AD del usuario en la tabla pivot.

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

El endpoint `POST /student/game/{collectionGameId}/result` está protegido por autenticación. `EnsoCollectionGame::findOrFail($collectionGameId)` verifica que el juego existe — las rutas del dashboard del alumno solo exponen collection_game_ids de sus propias colecciones. El `student_id` se toma de `Auth::id()`, no del payload. Inmediatamente tras guardar la sesión, `RiskCalculatorService::compute()` actualiza el nivel de riesgo del alumno de forma síncrona.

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

Usamos el Laravel AI SDK, que abstrae la comunicación con modelos de lenguaje. La ventaja es que el modelo concreto es configurable sin modificar código — se puede cambiar de Claude a GPT u otro modelo actualizando la configuración. Los prompts están estructurados para generar texto pedagógico sin lenguaje clínico a partir del contexto de datos reales del alumno.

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

Los usuarios locales — familiares, psicólogas externas — pueden seguir accediendo con credenciales propias. Los usuarios internos — docentes, alumnos, SOP — dependen de Azure AD para autenticarse y no tienen mecanismo de fallback en la versión actual. Es una limitación conocida y documentada.

---

**¿Por qué las credenciales SMTP no están en el `.env` de Laravel?**

*Buena práctica de seguridad.*

Porque en el `.env` de Laravel están disponibles para el código de la aplicación. Si hay una vulnerabilidad de exposición de variables de entorno, las credenciales SMTP quedarían expuestas. En cambio, n8n las gestiona internamente en su propio contenedor — el único punto de contacto entre Laravel y n8n es un webhook HTTP con el payload `{ email, name, activation_url }`.

---

## 8. PROYECTO Y EQUIPO

---

**¿Cuál fue el mayor desafío técnico?**

*Cada miembro debería tener su propia respuesta.*

- **Jan**: Integrar los canales privados de Reverb con la gestión de estado reactivo del chat en React. La autorización de canal tiene que ocurrir en el servidor, pero el cliente necesita saber el resultado para actualizar la UI de forma coherente.
- **Elia**: Diseñar el modelo de datos para que las queries sobre tablas legacy y tablas `enso_` fueran eficientes sin introducir acoplamiento bidireccional.
- **Alizon**: La comunicación asíncrona entre el job de Laravel y el microservicio Python — especialmente el manejo de errores cuando Insight no responde y garantizar que los datos de sesión no se pierden.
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

**¿Por qué el chat del alumno requiere aprobación del familiar pero los juegos no?**

*Pregunta pedagógica y de diseño.*

Los juegos son actividades asignadas por el equipo profesional del centro — el SOP o el docente los configuran y asignan. La supervisión ya está implícita en la asignación. El chat, en cambio, implica comunicación directa entre un menor y un orientador fuera del aula — algo que legalmente requiere conocimiento y consentimiento del responsable legal del menor.

---

**¿Ensō está en uso real en Monlau ahora mismo?**

*Pregunta sobre el impacto real.*

El sistema ha sido validado con el equipo SOP de Monlau usando la estructura real de la base de datos del centro. El despliegue en producción definitivo está pendiente de la validación pedagógica final con el equipo y del proceso de revisión institucional previo a usar datos reales de alumnos.

---

---

## 9. TÉCNICAS

---

**¿Qué ocurre a nivel HTTP en una navegación Inertia?**

*Quieren saber si entendéis el protocolo, no solo la abstracción.*

Inertia intercepta el click antes de que el navegador haga la navegación. Emite un `XMLHttpRequest` con la cabecera `X-Inertia: true`. Laravel detecta esa cabecera en el middleware `HandleInertiaRequests` y en vez de devolver HTML completo responde con un JSON `{component, props, url, version}`. React recibe ese JSON y sustituye el componente actual sin recargar la página — sin perder el estado global de la aplicación.

---

**¿Cómo se compilan las variables `VITE_` y qué pasa si cambiáis el `.env` sin recompilar?**

*Relevante porque el WebSocket usa `VITE_REVERB_HOST` — un error aquí explica muchos bugs de entorno.*

Vite hace un reemplazo literal de `import.meta.env.VITE_*` en tiempo de compilación. Los valores quedan grabados en el bundle JavaScript resultante — no se leen en runtime. Si cambiáis `.env` sin ejecutar `npm run dev` (o `npm run build`), el bundle antiguo sigue usando los valores anteriores. Es por eso que en un nuevo entorno el primer paso obligatorio es recompilar.

---

**¿Cómo funciona `SoftDeletes` a nivel SQL?**

*Pregunta técnica de ORM — buscan profundidad real.*

Eloquent registra un global scope en el modelo que añade `AND deleted_at IS NULL` a todas las queries automáticamente. Esto incluye relaciones cargadas con `with()`. Para incluir registros eliminados se usa `withTrashed()`, para solo los eliminados `onlyTrashed()`. Las foreign keys siguen existiendo en base de datos — ningún registro se huerfana. La restauración es un `UPDATE` de `deleted_at` a `NULL`.

---

**¿Qué devuelve el servidor cuando `CheckEnsoRole` rechaza la petición?**

*Seguridad a nivel middleware — diferente en Inertia que en una API REST tradicional.*

El middleware llama a `abort(403)`. En una petición Inertia, el middleware `HandleInertiaRequests` detecta el código 403 y Inertia en el cliente redirige a la página de error configurada. En una petición API pura (sin cabecera `X-Inertia`), Laravel devuelve un JSON `{"message": "Forbidden"}` con HTTP 403.

---

**¿Cómo garantizáis que los props de Inertia no filtran datos sensibles del modelo?**

*Sobre el riesgo de serialización automática.*

Nunca pasamos el modelo completo — siempre construimos un array explícito con solo los campos necesarios en el controlador. El método `Inertia::render('Componente', ['prop' => valor])` solo expone lo que se pone ahí. El middleware `HandleInertiaRequests` comparte datos globales (nombre, rol, slugs) también definidos explícitamente — no hay serialización automática de modelos Eloquent.

---

**¿Cómo sincroniza `AzureGroupService` los grupos AD sin perder asignaciones manuales?**

*Detalle de implementación del RBAC.*

Usa `syncWithoutDetaching()` en la relación BelongsToMany entre `EnsoUser` y `AdGroup`. Este método añade los grupos nuevos y elimina los que ya no vienen de Azure AD, pero no toca ninguna otra relación (asignaciones directas, membresías en grupos Ensō). La sincronización ocurre en cada login OAuth via `MicrosoftAuthController@callback`.

---

**¿Cómo calcula `RiskCalculatorService` el nivel de riesgo del alumno?**

*Quieren entender el algoritmo concreto, no solo "evalúa las reglas".*

`compute(studentId)` recoge las últimas sesiones válidas del alumno del último mes. Para cada sesión evalúa las `risk_rules` de la colección en orden `alto → medio → bajo` y asigna un peso numérico (alto=3, medio=2, bajo=1). Calcula la media de todos los pesos y la mapea de vuelta a un nivel: el resultado se persiste en `enso_student_metrics` via `upsert()` — un solo SQL que crea o actualiza.

---

## 10. DE DECISIÓN

---

**¿Por qué usáis conexión directa a la BD de Monlau y no una API?**

*Quieren saber si fue una decisión deliberada o una chapuza.*

Deliberada. Monlau no tiene una API pública sobre su base de datos — construir y mantener una requeriría implicar al departamento de TIC del centro durante el desarrollo. La conexión directa en solo lectura (nunca INSERT ni UPDATE en tablas sin prefijo `enso_`) nos daba acceso inmediato a datos reales. El riesgo —acoplamiento al esquema legacy— está documentado y acotado: si el esquema cambia, solo afecta a las queries de lectura de Ensō, no a sus datos propios.

---

**¿Por qué `database` como driver de colas en vez de Redis?**

*Trade-off clásico simplidad vs rendimiento.*

PostgreSQL ya estaba en el stack. Redis añadiría un séptimo contenedor, configuración adicional y un punto más de fallo. Para el volumen actual — pocos jobs de análisis por día — el driver de base de datos es más que suficiente. Si el sistema escala a miles de sesiones simultáneas, migrar a Redis solo requiere cambiar `QUEUE_CONNECTION` en `.env` — la lógica de los jobs es indiferente al driver.

---

**¿Por qué n8n para los emails de activación en vez de usar Laravel Mail?**

*Buscan que entiendáis las implicaciones de seguridad.*

Dos razones: seguridad y mantenibilidad. Primero, las credenciales SMTP nunca tocan el `.env` de Laravel — si hay una vulnerabilidad de exposición de variables de entorno, las credenciales de correo no se ven comprometidas. Segundo, el equipo de TIC del centro puede cambiar plantillas de email o credenciales SMTP en n8n sin tocar código ni hacer deploy — es operacional, no técnico.

---

**¿Por qué Python para Ensō-Insight en vez de PHP?**

*El único microservicio — necesitan justificación.*

PHP no tiene equivalentes maduros de Pandas, NumPy y Scikit-learn. El cálculo de métricas cognitivas — fatiga, variabilidad, span de memoria — requiere operaciones estadísticas sobre arrays de ensayos que en Python son triviales y bien testeadas. La separación como microservicio también permite evolucionar el análisis (añadir modelos ML más complejos) sin modificar Laravel.

---

**¿Por qué React 19 + Inertia en vez de Livewire para el frontend reactivo?**

*Comparación con la alternativa más natural en Laravel.*

Livewire acopla la reactividad al servidor: cada interacción dispara un request. Los juegos cognitivos tienen estado local complejo — timers, animaciones, feedback inmediato — que requiere control total en el cliente. Con React, ese estado vive en el componente sin roundtrips al servidor. Inertia nos da lo mejor de ambos mundos: autenticación y autorización de Laravel con la capacidad de React para estado local complejo.

---

**¿Por qué el chat requiere aprobación del familiar pero los juegos no?**

*Buscan que justifiquéis el diseño desde la lógica pedagógica y legal, no solo técnica.*

Los juegos son actividades asignadas por el profesional del centro — el SOP o el docente los configuran explícitamente. La autorización ya está en la asignación. El chat, en cambio, es comunicación directa entre un menor y un orientador fuera del contexto de aula — algo que requiere que el responsable legal esté informado. Es un requisito pedagógico del equipo SOP de Monlau, no solo una decisión técnica nuestra.

---

## 11. DE FLUJOS

---

**Traza el flujo completo desde que el alumno pulsa "Enviar" en el chat hasta que el SOP ve el mensaje.**

*La pregunta más representativa de los WebSockets — deben conocer cada paso.*

1. React llama `router.post('/student/chat/{requestId}/message', {content})` via Inertia.
2. `ChatController@store` valida, crea `EnsoChatMessage` en base de datos, dispara el evento `ChatMessageSent`.
3. `ChatMessageSent` implementa `ShouldBroadcast`. Reverb lo emite al canal `chat.{supportRequestId}`.
4. Tanto el SOP como el alumno tienen Laravel Echo suscrito a ese canal privado.
5. El listener en React recibe el evento y añade el mensaje al estado local — sin recargar la página.

---

**Traza el flujo completo de un login OAuth con Microsoft desde el click hasta el dashboard.**

*Quieren verificar que entendéis el ciclo completo de autenticación.*

1. Usuario hace click en "Entrar con Microsoft" → `GET /auth/microsoft` → `MicrosoftAuthController@redirect` genera el URL de autorización de Azure con el `client_id` y `tenant_id` del `.env`.
2. Usuario se autentica en Microsoft → redirige a `/auth/microsoft/callback` con un `code`.
3. `MicrosoftAuthController@callback` intercambia el código por un access token via Microsoft OAuth2.
4. Llama a Microsoft Graph (`/me` y `/me/memberOf`) para obtener perfil y grupos AD.
5. `AzureGroupService` sincroniza los grupos AD del usuario en la tabla pivot usando `syncWithoutDetaching()`.
6. `EnsoUser` se encuentra por `external_user_id` o se crea si es el primer login.
7. La sesión de Laravel se crea. `activeRole()` determina el rol. `dashboardPath()` devuelve la ruta correspondiente. Redirect al dashboard.

---

**Traza el flujo desde que el alumno completa un juego hasta que el SOP ve el riesgo actualizado.**

*Integra React, Laravel, RiskCalculatorService, Queue y Insight — el flujo más completo del sistema.*

1. El componente React del juego llama `onGameComplete({numErrors, duration, detail})`.
2. `Play.tsx` invoca el callback `onResult(collectionGameId, result)` del padre.
3. El padre llama `router.post('/student/game/{collectionGameId}/result', data)`.
4. `GamesController@result` (Student) llama al padre `ApiGamesController@result`: valida datos, crea `EnsoGameSession` con `student_id = Auth::id()`, despacha `AnalyzeGameSession::dispatch($session->id)` y llama `RiskCalculatorService::compute(Auth::id())` de forma síncrona.
5. `compute()` recoge las sesiones válidas del último mes, evalúa las `risk_rules` de cada colección, pondera los niveles y persiste el resultado en `enso_student_metrics` via `upsert()`.
6. En paralelo, el worker del contenedor `queue` procesa `AnalyzeGameSession`: llama `InsightService::analyze($sessionId)` → HTTP POST al `insight-service` Python → recibe métricas y texto → persiste en `enso_game_metrics` y `enso_insights`.
7. La próxima vez que el SOP abre la ficha del alumno, `LoadsStudentReport` carga los datos actualizados incluyendo el nuevo `risk_level` de `enso_student_metrics`.

---

**Traza el flujo de activación de un usuario local (familiar externo).**

*Detalle de seguridad — token, TTL, canal n8n.*

1. Admin crea el usuario familiar desde el panel → `ActivationService` genera `Str::random(64)`, lo almacena hasheado en `enso_users.activation_token` con `activation_expires_at = now() + 48h`.
2. Laravel hace `POST http://n8n:5678/webhook/send-activation-email` con `{email, name, activation_url}`.
3. n8n recibe el webhook y envía el email de activación via SMTP (credenciales solo en n8n).
4. El familiar hace click en el enlace → `GET /activate/{token}` → `ActivationController@show` busca el usuario por token, verifica que no ha expirado y que está bajo el middleware `guest`.
5. El familiar introduce su contraseña → `POST /activate/{token}` → contraseña hasheada guardada, `activation_token` y `activation_expires_at` se eliminan de la fila (single-use).
6. El familiar es redirigido al login con acceso activo.

---

**Traza el flujo de una solicitud de apoyo desde el alumno hasta que el chat se abre.**

*Flujo multi-actor — alumno, familiar y SOP en secuencia.*

1. Alumno en "Mi Espacio" hace click en "Solicitar apoyo" → `POST /student/support-request`.
2. `SupportRequestController@store` crea `EnsoSupportRequest` con `status = pending`.
3. Si el alumno es menor (`isMinor() === true`), el SOP ve la solicitud en su inbox (`private-sop.inbox`) pero el chat no está activo — necesita aprobación del familiar.
4. El evento `SupportRequestUpdated` se emite a `notifications.user.{familyId}`. El familiar ve la notificación en su dashboard.
5. Familiar aprueba: `PATCH /family/support-request/{id}/approve` → status cambia a `approved` → `SupportRequestUpdated` se emite de nuevo.
6. El SOP ve el estado actualizado en su inbox via WebSocket. Puede abrir el chat — el canal `chat.{supportRequestId}` ya autoriza al SOP y al alumno a suscribirse.

---

## PREGUNTAS BREVES — RESPUESTA EN 10 SEGUNDOS

| Pregunta | Respuesta |
|----------|-----------|
| ¿Cuántas tablas tiene la base de datos de Ensō? | Las propias con prefijo `enso_` más las legacy de Monlau que consultamos en lectura |
| ¿Cuántos contenedores Docker hay? | 6: nginx, app, postgres, reverb, queue, n8n |
| ¿Qué puerto usa Reverb? | 8080 |
| ¿Qué es un slug en vuestro RBAC? | Un permiso granular asignado a un rol (ej: `support.manage`, `users.manage`) |
| ¿Cuántos roles hay? | 5: admin, sop, teacher, student, family |
| ¿Qué es `LoadsStudentReport`? | Un trait de Laravel compartido entre los tres controladores que acceden a la ficha del alumno, para no duplicar lógica de carga de datos |
| ¿Qué hace `syncWithoutDetaching()`? | Sincroniza la membresía en grupos Ensō preservando asignaciones manuales previas — solo añade o elimina las que han cambiado en Azure AD |
| ¿Cuántos juegos cognitivos hay? | 21, en 7 dominios |
| ¿Qué es `RiskCalculatorService`? | El servicio que evalúa las `risk_rules` de la colección al guardar cada sesión de juego y actualiza el nivel de riesgo del alumno |
