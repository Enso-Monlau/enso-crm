.PHONY: build up down restart logs shell dev start

# Build Docker containers
build:
	docker compose build

# Start containers in detached mode
up:
	docker compose up -d

# Run Vite dev server in background (port 5173)
dev:
	docker exec -d enso_app bash -c "cd /var/www && npm run dev -- --port 5173 --strictPort"

# Start project (up + dev) - Access: http://localhost:8080
start:
	docker compose up -d
	docker exec -d enso_app bash -c "cd /var/www && npm run dev -- --port 5173 --strictPort"
	@echo "App running at http://localhost:8080"

# Stop and remove containers
down:
	docker-compose down

# Restart containers
restart:
	docker-compose down && docker-compose up -d

# View logs
logs:
	docker-compose logs -f

# Access app container shell
shell:
	docker-compose exec app bash

# Generate Laravel APP_KEY
key:
	docker exec enso_app php artisan key:generate