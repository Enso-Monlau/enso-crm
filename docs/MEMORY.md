# ensō CRM — Guia de la Memòria Tècnica

> Document de referència per redactar la memòria tècnica del projecte. Per a cada secció s'indica d'on prové el contingut i quins diagrames calen.

---

## Esquema de la memòria

### 0. Resum executiu
- 1 pàgina màxim.
- Sintetitza el problema, la solució, el stack i el resultat.
- **Contingut**: redactar lliurement un cop totes les seccions estiguin completes.

---

### 1. Motivació i objectius
- Context: el centre Monlau necessitava centralitzar el seguiment cognitiu i emocional de l'alumnat.
- Problema: eines disperses, sense historial, sense indicadors de risc automatitzats.
- Objectiu principal: CRM intern per a l'equip SOP i psicòlogues.
- **Contingut**: redactar lliurement a partir del context funcional (`docs/internal/Context.md`).

---

### 2. Anàlisi de requeriments

#### 2.1 Actors del sistema
→ Secció 5 de `ARCHITECTURE.md` (Sistema de rols i permisos).
→ `docs/ROLES.md` (mapa de rutes per rol).

Actors: **admin**, **sop**, **teacher**, **student**, **tutor**.

#### 2.2 Casos d'ús principals
- Gestió d'usuaris i grups (admin)
- Seguiment d'alumnes: sessions de joc, SOP tracking, alertes de risc (sop, teacher)
- Joc gamificat i xat SOP (student)
- Aprovació de sessions i sol·licituds de xat (tutor)
- Gestió de col·leccions i exercicis (sop, teacher)

#### 2.3 Requeriments no funcionals
- Autenticació via Azure AD (OAuth 2.0) per a usuaris Monlau
- Comunicació en temps real (WebSockets) per al xat i notificacions
- Arquitectura monolítica sense REST API pública
- Disseny gamificat per a alumnes (layout diferenciat)

---

### 3. Planificació
- Metodologia, fases, diagrama de Gantt.
- **Contingut**: redactar lliurement (sprint history de git, tickets, etc.).

---

### 4. Arquitectura i decisions tècniques
→ `docs/ARCHITECTURE.md` seccions 1–3 i 10.

#### 4.1 Stack tecnològic
→ `ARCHITECTURE.md` §1 (taula de tecnologies).

#### 4.2 Arquitectura monolítica amb Inertia.js
→ `ARCHITECTURE.md` §2.

**Diagrama necessari ★**: Cicle de petició Inertia (primera càrrega vs. navegació SPA). Veure §Diagrames.

#### 4.3 Comunicació en temps real
→ `ARCHITECTURE.md` §3.

**Diagrama necessari ★**: Flux de notificació WebSocket (acció servidor → Reverb → canal → Header.tsx).

#### 4.4 Decisions tècniques clau
- Inertia.js en comptes d'API REST → elimina la duplicació de lògica client/servidor.
- PostgreSQL amb `ILIKE` → cerca insensible a majúscules sense extensió.
- Tailwind CSS v4 sense fitxer de configuració → variables semàntiques al CSS.
- Jocs cognitius com a components React nadius o iframe → extensibilitat sense modificar el CRM.
- Laravel Reverb (self-hosted) en comptes de Pusher → sense dependència externa de pagament.
- n8n per a enviament d'emails d'activació → les credencials SMTP queden fora del CRM; el workflow és modificable sense tocar codi.

---

### 5. Explicació tècnica del projecte

#### 5.1 Estructura del codi
→ `ARCHITECTURE.md` §4 (back-end i front-end).

#### 5.2 Sistema d'autenticació
→ `ARCHITECTURE.md` §6 (Azure AD + login local) i §12 (creació i activació d'usuaris locals).

**Diagrama necessari ★**: Flux OAuth Azure AD complet (redirect → callback → upsert → sync AD groups → activeRole → dashboardPath).

Inclou:
- Flux local: `POST /login` → `Auth::attempt` → session → redirect
- Flux d'activació (usuaris locals): admin crea usuari → `ActivationService` genera token → n8n envia email → usuari estableix contrasenya → compte actiu

#### 5.3 Sistema de rols i permisos (RBAC)
→ `ARCHITECTURE.md` §5.
→ `docs/ROLES.md` (taula completa de slugs per rol i mapa de rutes).

**Diagrama necessari ★**: Resolució de rol en 3 nivells (directa → grup Enso → grup AD → fallback student).

#### 5.4 Reproductor de jocs (Play.tsx)
→ `ARCHITECTURE.md` §7 i §8.

**Diagrama necessari ★**: Flux complet de sessió de joc (SOP crea col·lecció → alumne juga → POST result → avaluació risk_rules → alerta).

Inclou: els dos modes (component React vs. iframe + postMessage).

#### 5.5 Comunicació i notificacions (Tutor, Alumne, SOP)
→ `ARCHITECTURE.md` §11.

Cobreix: flux de xat (sol·licitud → aprovació tutor → xat actiu → tancament) i flux de cites (SOP crea → aprovació tutor → notificació SOP).

#### 5.6 Col·leccions i paràmetres de joc
→ `ARCHITECTURE.md` §8.

Camps `min_errors`, `max_errors`, `min_time`, `max_time`, `xp`, `risk_rules` (JSON).

#### 5.7 Model de dades
→ `ARCHITECTURE.md` §9.

**Diagrama necessari ★**: ERD simplificat (entitats principals i relacions clau).

Entitats: `enso_users`, `enso_groups`, `ad_groups`, `enso_roles`, `enso_collections`, `enso_games`, `enso_game_sessions`, `enso_support_requests`, `enso_chat_messages`, `enso_appointments`, `enso_sop_tracking`.

---

### 6. Funcionalitats implementades

#### 6.1 Mòdul de jocs cognitius
- 21 jocs en 6 categories: atenció, memòria, planificació, llenguatge, visuoespacial, musical.
- Reproductor dual (React natiu / iframe).
- Resultats → sessió → avaluació automàtica de risk_rules → alertes.
- Perfil cognitiu visible per SOP i Teacher.

#### 6.2 Seguiment SOP
- Notes qualitatives (`enso_sop_tracking`) vinculades a l'alumne.
- Indicadors de risc automàtics (`low / medium / high`).
- **ensō·Insight**: job en cua que analitza tendències en resultats de jocs.
- **ensō·Report**: genera resums textuals per a informes pedagògics, exportables a PDF.

#### 6.3 Col·leccions i exercicis
- SOP o Teacher creen col·leccions de jocs amb paràmetres individuals.
- Assignació de col·leccions a grups o alumnes individuals.
- L'alumne veu els jocs pendents al seu dashboard.

#### 6.4 Xat SOP–Alumne (amb aprovació del tutor)
→ `ARCHITECTURE.md` §11 (flux complet).

#### 6.5 Calendari i cites
- SOP gestiona el calendari de sessions.
- Les cites amb alumnes que tenen tutor requereixen aprovació.
→ `ARCHITECTURE.md` §11 (flux d'aprovació).

#### 6.6 Gestió d'usuaris i grups (Admin)
- Directori d'usuaris: creació, edició, assignació de rol.
- **Creació d'usuaris locals**: admin omple el formulari → `POST /admin/users` → `ActivationService` genera token d'activació (64 chars, TTL 48 h) → HTTP POST al webhook de n8n → n8n envia email SMTP amb l'enllaç d'activació.
- **Flux d'activació**: usuari clica l'enllaç → `GET /activate/{token}` → estableix contrasenya → compte actiu.
- Grups manuals (`enso_groups`) + grups Azure AD (`ad_groups`).
- Sincronització automàtica de grups AD en cada login.
- Gestió de fitxers adjunts.
→ `ARCHITECTURE.md` §12 (flux complet amb diagrama de seqüència).

#### 6.7 Notificacions en temps real
- WebSocket via Laravel Reverb + Laravel Echo.
- Canals: `sop.inbox`, `notifications.user.{id}`, `chat.{id}`.
→ `ARCHITECTURE.md` §3 i §11.

#### 6.8 Autenticació dual
- Usuaris Monlau: Azure AD (OAuth 2.0 + Microsoft Graph API).
- Usuaris externs (psicòlogues): email + contrasenya local.
→ `ARCHITECTURE.md` §6.

---

### 7. Seguretat

#### 7.1 Autenticació i sessions
- Sessions Laravel amb `Session::regenerate()` en cada login (prevé session fixation).
- Contrasenyes locals amb `bcrypt` via cast `hashed` d'Eloquent; `null` fins a l'activació.
- OAuth 2.0 + PKCE via Azure AD per a usuaris Monlau (sense contrasenyes al sistema).
- CSRF protegit per defecte a totes les rutes `web` de Laravel.
- **Token d'activació**: 64 bytes aleatoris (`Str::random(64)`), unicitat garantida per BD, TTL de 48 hores. El token s'esborra de la BD un cop usat (un sol ús). Les rutes `/activate/{token}` estan sota middleware `guest`.
- Credencials SMTP no emmagatzemades al CRM: el workflow n8n és l'únic que les conté.

#### 7.2 Autorització (RBAC)
- Middleware `CheckEnsoRole` (`role:X`) a totes les rutes protegides.
- Middleware `CheckEnsoSlug` (`slug:X`) per a permisos granulars.
- No hi ha accés a cap ruta protegida sense sessió autenticada i rol validat.

#### 7.3 Aïllament de dades entre rols
- Els controladors filtren explícitament per `user_id` o per grups del rol autenticat.
- Un alumne no pot llegir dades d'un altre alumne; un tutor només veu els seus fills.
- Les rutes `/api/*` (SlideOvers) apliquen el mateix middleware de rol.

#### 7.4 Validació d'entrada
- Totes les peticions `POST/PUT` passen per `FormRequest` o `validate()` de Laravel.
- Les queries usen Eloquent (Query Builder parametritzat) → immune a SQL injection.
- Les respostes Inertia no exposen dades no tipades (props explícits per pàgina).

#### 7.5 WebSockets
- Canals privats autenticats via `routes/channels.php`.
- El canal `private-chat.{id}` verifica que l'usuari és el SOP, admin o l'alumne propietari.
- El canal `private-sop.inbox` és accessible únicament pels rols `sop` i `admin`.

#### 7.6 Infraestructura
- Nginx actua com a proxy invers; PHP-FPM no exposat directament.
- Variables sensibles (claus Azure, Reverb secrets) gestionades via `.env` (no al repositori).
- Soft deletes a totes les entitats crítiques (no s'esborra mai en dur des del CRM).

---

## Diagrames necessaris

Els diagrames que segueixen no estan inclosos als documents existents i cal crear-los per a la memòria. Tots els fluxos estan documentats als `ARCHITECTURE.md` §§ indicades.

| # | Diagrama | Prioritat | Font |
|---|---|---|---|
| 1 | **Arquitectura del sistema** — monòlit Laravel + Inertia + React + Reverb + PostgreSQL | ★★★ | `ARCHITECTURE.md` §2 |
| 2 | **Flux OAuth Azure AD** — redirect → callback → Graph API → upsert → activeRole → redirect | ★★★ | `ARCHITECTURE.md` §6 |
| 3 | **Resolució de rol (RBAC 3 nivells)** — directa → grup Enso → grup AD → fallback | ★★★ | `ARCHITECTURE.md` §5 |
| 4 | **Flux de sessió de joc** — col·lecció → dashboard → Play.tsx → POST result → risk_rules | ★★★ | `ARCHITECTURE.md` §7–8 |
| 5 | **ERD simplificat** — entitats principals i relacions (sense tots els camps) | ★★★ | `ARCHITECTURE.md` §9 |
| 6 | **Flux de xat i aprovació** — alumne sol·licita → tutor aprova → xat actiu → tancament | ★★ | `ARCHITECTURE.md` §11 |
| 7 | **Flux WebSocket de notificació** — acció → Reverb → canal → Header.tsx → UI | ★★ | `ARCHITECTURE.md` §3, §11 |
| 8 | **Flux d'activació d'usuari local** — admin crea → ActivationService → n8n webhook → email → usuari activa | ★★ | `ARCHITECTURE.md` §12 |

---

## Documents de referència

### Entregable (inclosos a `docs/`)

| Document | Contingut |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arquitectura completa: stack, Inertia, WebSockets, estructura de codi, RBAC, auth, jocs, col·leccions, model de dades, convencions, flux de comunicació |
| [ROLES.md](ROLES.md) | RBAC detallat: 5 rols, tots els slugs, mapa de rutes per rol, flux d'aprovació de suport psicològic |

### Internes (a `docs/internal/`, no incloses a l'entregable)

| Document | Contingut |
|---|---|
| `internal/ROUTING.md` | Tots els controladors amb queries, validacions i shapes de resposta |
| `internal/Context.md` | Context funcional complet: mòduls, model de dades, integracions |
| `internal/GAME_PLAY_FLOW.md` | Detall tècnic del reproductor: slugs, registry, controladors |
| `internal/TUTOR_FLOW.md` | Flux complet del tutor: xat, cites, WebSocket, restriccions |
| `internal/DB_GAPS.md` | Gaps del esquema de BD identificats durant el desenvolupament |
| `internal/FRONTEND_GAPS.md` | Pàgines front-end pendents d'implementar |
