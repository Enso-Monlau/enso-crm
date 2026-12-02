# =========================
# Variables
# =========================
DOCKER_COMPOSE=docker compose
APP_CONTAINER=app

# =========================
# Ayuda
# =========================
help:
	@echo "Comandos disponibles:"
	@echo "  make install      -> Instalación completa (backend + frontend)"
	@echo "  make backend      -> Levanta backend y prepara Laravel"
	@echo "  make frontend     -> Instala dependencias frontend"
	@echo "  make start        -> Arranca todos los servicios (app, reverb, queue) + Vite"
	@echo "  make stop         -> Detiene contenedores"
	@echo "  make logs         -> Logs de todos los servicios"
	@echo "  make logs-reverb  -> Logs del servidor WebSocket (Reverb)"
	@echo "  make logs-queue   -> Logs del worker de cola"
	@echo "  make migrate      -> Ejecuta migraciones"
	@echo "  make bash         -> Entra al contenedor app"
	@echo "  make reset-db     -> Resetea la BD sin borrar el cluster"
	@echo "  make test         -> Ejecuta los tests (crea la BD enso_testing si falta)"
	@echo "  make e2e          -> Tests E2E con Playwright en un entorno Docker aislado"

# =========================
# Instalación
# =========================
install: backend frontend
	@echo "✅ Proyecto instalado correctamente"

backend:
	$(DOCKER_COMPOSE) up -d --build
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) composer install
	$(DOCKER_COMPOSE) restart reverb queue
# 	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan key:generate

frontend:
	npm install

# =========================
# Desarrollo
# =========================
start:
	$(DOCKER_COMPOSE) up -d
	npm run dev

stop:
	$(DOCKER_COMPOSE) down

logs:
	$(DOCKER_COMPOSE) logs -f

logs-reverb:
	$(DOCKER_COMPOSE) logs -f reverb

logs-queue:
	$(DOCKER_COMPOSE) logs -f queue

# =========================
# Utilidades
# =========================
migrate:
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan migrate

bash:
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) bash

reset-db:
	@echo "🔄 Reseteando base de datos..."
	$(DOCKER_COMPOSE) exec postgres reset-db.sh
	@echo "📥 Restaurando estructura desde 02-estructura.sql..."
	$(DOCKER_COMPOSE) exec postgres psql -U postgres -d enso -f //docker-entrypoint-initdb.d/02-estructura.sql 
	@echo "🧱 Ejecutando migraciones..."
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan migrate --seed
	@echo "✅ Base de datos reseteada correctamente"

# =========================
# Tests (PostgreSQL: las migraciones usan DDL específico de pg)
# =========================
test:
	-$(DOCKER_COMPOSE) exec postgres psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname='enso_testing'" | grep -q 1 || \
		$(DOCKER_COMPOSE) exec postgres psql -U postgres -c "CREATE DATABASE enso_testing"
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan test

# =========================
# Tests E2E (Playwright) — entorno aislado docker-compose.e2e.yml (puertos 8010/8090)
# =========================
e2e:
	npm run build:e2e
	npm run e2e:up
	npx playwright test; status=$$?; npm run e2e:down; exit $$status
