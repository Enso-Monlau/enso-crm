.PHONY: install build start stop restart logs shell migrate key

# ==============================================================================
# SETUP INICIAL (ejecutar una sola vez al clonar el proyecto)
# ==============================================================================

# Instalación completa del proyecto
install: build
	cp src/.env.example src/.env
	docker compose up -d
	docker exec enso_app composer install
	docker exec enso_app npm install
	docker exec enso_app php artisan key:generate
	docker exec enso_app php artisan migrate
	@echo ""
	@echo "============================================"
	@echo "  Instalacion completa!"
	@echo "  Ejecuta: make start"
	@echo "  Accede a: http://localhost:8080"
	@echo "============================================"

# Construir contenedores Docker
build:
	docker compose build

# ==============================================================================
# USO DIARIO
# ==============================================================================

# Iniciar proyecto (ejecutar cada vez que quieras trabajar)
start:
	docker compose up -d
	docker exec -d enso_app bash -c "cd /var/www && npm run dev -- --port 5173 --strictPort"
	@echo "App running at http://localhost:8080"

# Detener proyecto
stop:
	docker compose down

# Reiniciar proyecto
restart: stop start

# ==============================================================================
# UTILIDADES
# ==============================================================================

# Ver logs de los contenedores
logs:
	docker compose logs -f

# Acceder al shell del contenedor
shell:
	docker exec -it enso_app bash

# Ejecutar migraciones
migrate:
	docker exec enso_app php artisan migrate

# Generar APP_KEY
key:
	docker exec enso_app php artisan key:generate
