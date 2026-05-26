# Flujo de juego — Referencia técnica del motor de juegos

Este documento describe la arquitectura del reproductor de juegos, el sistema de registro y el flujo completo desde que el alumno pulsa "Jugar" hasta que el resultado queda guardado.

---

## Estado actual (completamente implementado)

| Componente | Archivo | Estado |
|-----|-------|-------|
| Overlay de juego (`Play.tsx`) con soporte iframe y componente React | `resources/js/Components/modules/Play.tsx` | ✅ |
| Dashboard del alumno con juegos pendientes | `app/Http/Controllers/Student/DashboardController.php` | ✅ |
| Guardado de resultado vía Inertia | `app/Http/Controllers/Student/GamesController.php` | ✅ |
| Guardado de resultado vía JSON (fetch) | `app/Http/Controllers/Api/GamesController.php` | ✅ |
| Registro slug → componente React (21 juegos) | `resources/js/Components/games/registry.tsx` | ✅ |
| Toggle de validez de sesión | `app/Http/Controllers/Api/GameSessionsController.php` | ✅ |

---

## Juegos registrados en `registry.tsx`

Todos los juegos están implementados como componentes React nativos y registrados con su slug:

| Slug | Componente | Categoría |
|---|---|---|
| `gonogo` | `Gonogo` | attention |
| `stop-signal` | `StopSignal` | attention |
| `sustained-attention` | `SustainedAttention` | attention |
| `visual-attention` | `VisualAttention` | attention |
| `auditory-attention` | `AuditoryAttention` | attention |
| `visual-memory` | `VisualMemory` | memory |
| `reverse-sequence` | `ReverseSequence` | memory |
| `tower-of-hanoi` | `TowerOfHanoi` | planning |
| `trail-making` | `TrailMaking` | planning |
| `logical-sequences` | `LogicalSequences` | planning |
| `hidden-rule` | `HiddenRule` | planning |
| `known-words` | `KnownWords` | language |
| `lexical-decision` | `LexicalDecision` | language |
| `words-box` | `WordsBox` | language |
| `phonologic-awerness` | `PhonologicAwerness` | language |
| `ubongo` | `Ubongo` | visuospatial |
| `overlapped-figures` | `OverlappedFigures` | visuospatial |
| `visual-search` | `VisualSearch` | visuospatial |
| `color-discrimination` | `ColorDiscrimination` | visuospatial |
| `melodic-sequence` | `MelodicSequence` | musicals |
| `rhythm-memory` | `RhythmMemory` | musicals |

> **Nota:** `VoiceFlow` existe como componente en `resources/js/Components/games/VoiceFlow/` pero **no está registrado** en `registry.tsx`. El slug `voice-flow` no está en el mapa de juegos.

---

## Cómo añadir un nuevo juego

### 2. Contrato del componente React de juego

Cada componente en `resources/js/Components/games/` debe aceptar la prop `onGameComplete` y llamarla al terminar:

```typescript
import { GameComponentProps } from '@/Components/games/registry';

// Ejemplo para Gonogo:
export const Gonogo: React.FC<GameComponentProps> = ({ onGameComplete }) => {
    // ... lógica del juego ...

    const handleGameEnd = () => {
        onGameComplete({
            numErrors: commissionErrors + omissionErrors,
            duration:  totalDurationMs,
            detail:    trialResults,   // opcional, datos detallados
        });
    };

    // ...
};
```

**Contrato `StandardGameResult`** (definido en `registry.tsx`):
```typescript
interface StandardGameResult {
    numErrors: number;              // errores cometidos
    duration:  number;              // duración en milisegundos
    detail?:   Record<string, unknown>[];  // datos por ensayo (opcional)
}
```

---

### 3. Asignar slug en la BD y registrar en el registry

Editar `resources/js/Components/games/registry.tsx` y añadir los juegos al mapa:

```typescript
// Importar los componentes
import { Gonogo }         from './attention/Gonogo';
import { KnownWords }     from './language/KnownWords';
import { TowerOfHanoi }   from './planning/TowerOfHanoi';
// ...

const GAME_REGISTRY: Record<string, React.FC<GameComponentProps>> = {
    'gonogo':         Gonogo,
    'known-words':    KnownWords,
    'tower-of-hanoi': TowerOfHanoi,
    // ...
};
```

El slug aquí debe coincidir **exactamente** con el valor en `enso_games.slug`.

---

## Cómo funciona el flujo completo

```
Alumno entra al dashboard
    ↓
Student\DashboardController::index()
    → Busca grupos del alumno (enso_users_groups → enso_groups)
    → Busca colecciones asignadas (enso_collections_groups)
    → Filtra collection_games ya jugados (enso_games_sessions WHERE student_id)
    → Devuelve pendingGames[] con { id: collectionGameId, slug, name, gamePath, ... }
    ↓
Student/Dashboard.tsx renderiza GameCards con los juegos pendientes
    ↓
Alumno pulsa "Jugar"
    ↓
Play.tsx se abre en pantalla completa
    → Si game.slug está en GAME_REGISTRY  → renderiza el componente React directamente
    → Si game.slug NO está en registry    → carga game.gamePath en un <iframe>
    ↓
El juego termina:
    → Modo React nativo: llama onGameComplete({ numErrors, duration, detail })
    → Modo iframe: emite postMessage({ type: 'enso:game:result', numErrors, duration })
    ↓
Play.tsx llama onResult(collectionGameId, result)
    ↓
Student/Dashboard.tsx hace POST /student/game/{collectionGameId}/result
    ↓
Student\GamesController::result()
    → Valida numErrors y duration
    → Busca EnsoCollectionGame por collectionGameId
    → Crea EnsoGameSession { collection_game_id, student_id, num_errors, duration, played_at }
    → is_valid = true por defecto (el SOP puede cambiarlo después)
    → Devuelve back() → Inertia refresca el dashboard
    ↓
El juego desaparece de "pendingGames" (ya tiene sesión registrada)
```

---

## Rutas registradas

```
GET  /student/dashboard                     → Student\DashboardController@index
POST /student/game/{collectionGameId}/result → Student\GamesController@result   (Inertia)
POST /api/games/{collectionGameId}/result    → Api\GamesController@result        (JSON)
```

La ruta `/api/games/{id}/result` es la misma lógica pero devuelve JSON en lugar de `back()`.  
Útil si en el futuro Play.tsx usa `fetch()` directamente en modo componente React.

---

## Parámetros de sesión (para el SOP)

La tabla `enso_collections_games` tiene campos de configuración que el SOP puede consultar al revisar los resultados de un alumno:

| Campo | Descripción |
|-------|-------------|
| `min_errors` | Mínimo de errores esperados en condiciones normales |
| `max_errors` | Máximo de errores esperados en condiciones normales |
| `min_time` | Duración mínima esperada en ms |
| `max_time` | Duración máxima esperada en ms |

Estos parámetros **no condicionan el guardado** de la sesión — son contexto para que el SOP interprete los resultados del alumno. El sistema guarda todas las sesiones tal como llegan.

---

## Notas importantes

- **`id` en `PendingGame`** es el `collection_game_id` (de `enso_collections_games`), NO el `enso_games.id`. El endpoint de resultado necesita la entrada pivot para saber en qué colección se jugó.
- **Sesiones múltiples**: la tabla `enso_games_sessions` tiene `id` autoincremental, por lo que un alumno puede jugar el mismo juego varias veces (se guardan todas las sesiones con historial completo).
- **Toggle de validez**: el SOP puede marcar una sesión como inválida desde el StudentReport mediante `PATCH /api/game-sessions/{sessionId}/is-valid`. Las sesiones inválidas no se eliminan, solo se excluyen del análisis.
- **Modo iframe (fallback)**: si el slug no está en el registry o es `undefined`, Play.tsx carga `gamePath` en un `<iframe>`. El juego externo debe emitir `window.parent.postMessage({ type: 'enso:game:result', numErrors, duration }, '*')` al terminar.
- **`game.path`** en `enso_games` contiene la URL del juego externo para el modo iframe. Los juegos nativos ignoran este campo.
