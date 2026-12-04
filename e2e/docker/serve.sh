#!/bin/sh
# Arranque del contenedor app del entorno E2E: dependencias, BD sembrada y servidor.
set -e
[ -f vendor/autoload.php ] || composer install --no-interaction --no-progress --prefer-dist
php artisan config:clear >/dev/null && php artisan route:clear >/dev/null && php artisan view:clear >/dev/null
php artisan migrate --seed --force
php artisan storage:link >/dev/null 2>&1 || true
exec php artisan serve --host=0.0.0.0 --port=8000 --no-reload
