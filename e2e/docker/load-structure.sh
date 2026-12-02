#!/bin/sh
# Carga database/sql/02-estructura.sql en la BD E2E.
# El volcado fija search_path='' y el índice idx_user_data_last_name1_trgm llama a
# unaccent_immutable(), que usa unaccent() sin esquema; con search_path=public sí resuelve.
set -e
sed "s/SELECT pg_catalog.set_config('search_path', '', false);/SELECT pg_catalog.set_config('search_path', 'public', false);/" \
    /e2e/02-estructura.sql \
  | psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -q
