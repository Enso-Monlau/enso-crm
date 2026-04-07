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
	@echo "  make install    -> Instalación completa (backend + frontend)"
	@echo "  make backend    -> Levanta backend y prepara Laravel"
	@echo "  make frontend   -> Instala dependencias frontend"
	@echo "  make start      -> Arranca backend + Vite"
	@echo "  make stop       -> Detiene contenedores"
	@echo "  make logs       -> Logs del backend"
	@echo "  make migrate    -> Ejecuta migraciones"
	@echo "  make bash       -> Entra al contenedor app"
	@echo "  make reset-db   -> Resetea la BD sin borrar el cluster"

# =========================
# Instalación
# =========================
install: backend frontend
	@echo "✅ Proyecto instalado correctamente"

backend:
	$(DOCKER_COMPOSE) up -d --build
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) composer install
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan key:generate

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

# =========================
# Utilidades
# =========================
migrate:
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan migrate

bash:
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) bash

reset-db:
	@echo "🔄 Reseteando base de datos..."
	$(DOCKER_COMPOSE) exec postgres psql -U postgres -c "DROP DATABASE IF EXISTS enso;"
	$(DOCKER_COMPOSE) exec postgres psql -U postgres -c "CREATE DATABASE enso;"
	@echo "📥 Restaurando estructura desde 02-estructura.sql..."
	$(DOCKER_COMPOSE) exec postgres psql -U postgres -d enso -f /docker-entrypoint-initdb.d/02-estructura.sql > /dev/null 2>&1
	@echo "🧱 Ejecutando migraciones..."
	$(DOCKER_COMPOSE) exec $(APP_CONTAINER) php artisan migrate --seed
	@echo "✅ Base de datos reseteada correctamente"
