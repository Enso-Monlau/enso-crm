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
	@echo "  make reset-db   -> Borra la BD, recrea contenedores y carga estructura desde el .sql"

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
	docker compose down -v
	docker compose up -d
