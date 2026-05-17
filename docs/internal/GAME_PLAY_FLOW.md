# Flujo de juego — Handoff para back-end

Este documento describe todo lo que ya está implementado y exactamente qué queda por hacer para que un alumno pueda jugar a los juegos de una colección.

---

## Estado actual

### ✅ Ya implementado (front-end + back-end)

| Qué | Dónde |
|-----|-------|
| Overlay de juego (`Play.tsx`) con soporte iframe y componente React | `resources/js/Components/modules/Play.tsx` |
| Dashboard del alumno con juegos pendientes reales | `app/Http/Controllers/Student/DashboardController.php` |
| Guardado de resultado vía Inertia | `app/Http/Controllers/Student/GamesController.php` |
| Guardado de resultado vía JSON (fetch) | `app/Http/Controllers/Api/GamesController.php` |
| Rutas registradas | `routes/web.php` |
| Registro slug → componente React (vacío, listo para rellenar) | `resources/js/Components/games/registry.tsx` |

---

## Lo que hace falta: Game Slugs

### 1. Asignar un slug a cada juego en la BD

Cada fila de `enso_games` debe tener un valor único en la columna `slug`.  
El slug es el identificador URL-friendly del juego.

```sql
-- Ejemplo de valores esperados
UPDATE enso_games SET slug = 'gonogo'         WHERE name = 'Go/No-Go';
UPDATE enso_games SET slug = 'known-words'    WHERE name = 'KnownWords';
UPDATE enso_games SET slug = 'tower-of-hanoi' WHERE name = 'Torre de Hanoi';
-- ... etc para cada juego
```

La columna ya existe en la migración con `unique`. Solo hay que rellenar los datos.

---

### 2. Adaptar cada componente React de juego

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

### 3. Registrar cada juego en el registry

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
    → Filtra collection_games ya jugados (enso_games_sessions)
    → Devuelve pendingGames[] con { id: collectionGameId, slug, name, gamePath, ... }
    ↓
Student/Dashboard.tsx renderiza GameCards con los juegos pendientes
    ↓
Alumno pulsa "Jugar"
    ↓
Play.tsx se abre en pantalla completa
    → Si game.slug está en registry  → renderiza el componente React directamente
    → Si game.slug NO está en registry → carga game.gamePath en un <iframe>
    ↓
El juego termina y llama onGameComplete({ numErrors, duration, detail })
    ↓
Play.tsx llama onResult(collectionGameId, result)
    ↓
Student/Dashboard.tsx hace POST /student/game/{collectionGameId}/result
    ↓
Student\GamesController::result()
    → Valida numErrors y duration
    → Busca EnsoCollectionGame por collectionGameId
    → Calcula is_valid comparando con min_errors/max_errors/min_time/max_time
    → Crea EnsoGameSession { collection_game_id, student_id, data, played_at }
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

- **`id` en `PendingGame`** es el `collection_game_id` (de `enso_collections_games`), NO el `enso_games.id`. Esto es necesario porque el endpoint de resultado necesita la entrada pivot.
- **Sesiones múltiples**: la tabla `enso_games_sessions` tiene `id` autoincremental, por lo que un alumno puede jugar el mismo juego varias veces (se guardan todas las sesiones).
- **Modo iframe (fallback)**: si el slug no está en el registry o es `undefined`, Play.tsx carga `gamePath` en un `<iframe>`. El juego externo debe emitir `window.parent.postMessage({ type: 'enso:game:result', numErrors, duration }, '*')` al terminar.
- **`game.path`** en `enso_games` debe contener la URL del juego externo para el modo iframe.
