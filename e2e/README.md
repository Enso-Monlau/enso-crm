# Tests E2E (Playwright)

Prueban ensō de punta a punta en un navegador real, contra un entorno Docker aislado
(`docker-compose.e2e.yml`): PostgreSQL efímero, Laravel (`artisan serve`) y Reverb.
No tocan la BD de desarrollo ni producción.

## Ejecutar en local

```bash
npm ci
npx playwright install chromium      # solo la primera vez
make e2e                             # build + entorno + tests + parar entorno
```

O paso a paso (útil mientras se escriben tests):

```bash
npm run build:e2e                    # assets con las variables de .env.e2e (Reverb en ws://localhost:8090)
npm run e2e:up                       # tarda ~1 min: composer, migraciones y DatabaseSeeder
npx playwright test                  # o: npx playwright test --ui
npx playwright show-report e2e/playwright-report
npm run e2e:down                     # borra la BD efímera
```

- Web en http://localhost:8010, Reverb en 8090 (solo 127.0.0.1; no chocan con desarrollo).
- Tras cambiar código PHP hay que reiniciar el contenedor `app` (opcache no revalida),
  y lo más fiable es `e2e:down` + `e2e:up` para empezar con la BD limpia.
- Tras cambiar código React: `npm run build:e2e`.

## Qué cubren

| Archivo | Flujo |
|---|---|
| `auth.setup.ts` | Inicia sesión con cada rol una vez y guarda la sesión (`e2e/.auth/`) |
| `auth.spec.ts` | Login incorrecto, invitado → login, cada rol llega a su panel, el alumnado no entra en otros paneles ni en la API |
| `teacher-scope.spec.ts` | El profesorado solo ve a su alumnado; buscador de «Mis alumnos»; 403 en informes y ficha de alumnado ajeno |
| `sop-tracking.spec.ts` | El SOP crea un seguimiento con PDF y lo descarga; el docente ve los públicos y no los privados; no descarga adjuntos de alumnado ajeno; invitado → login |
| `student.spec.ts` | Estado de ánimo; abrir/cerrar un juego; una partida terminada sale de pendientes, el SOP la ve en «Sesiones» y al invalidarla vuelve a pendientes |
| `realtime.spec.ts` | El navegador conecta por WebSocket con Reverb |

Las cuentas son las del sembrado (`admin@`, `sop@`, `teacher@`, `student@`, `tutor@enso.local`,
contraseña `password`) y **solo existen en la BD efímera** de este entorno.

Lo que **no** cubren:
- La partida en sí: el resultado se envía al mismo endpoint que usa el Dashboard al acabar un juego.
- El cálculo de métricas del `insight-service`: en este entorno los análisis quedan en cola.
  Eso lo cubren los tests de PHP (`InsightServiceTest`) y de pytest (`services/insight-service/tests`).

## CI

`.github/workflows/tests.yml` ejecuta en cada PR los tests de PHP (Pest), de Python (pytest) y estos E2E.
Si fallan los E2E, el informe HTML, las trazas y los vídeos se suben como artefacto `playwright-report`.
