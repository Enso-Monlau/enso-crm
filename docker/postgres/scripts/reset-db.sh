#!/bin/bash

echo "🔪 Terminando conexiones activas..."
psql -U postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'enso' AND pid <> pg_backend_pid();" > /dev/null 2>&1

echo "🗑️ Eliminando base de datos..."
psql -U postgres -c "DROP DATABASE IF EXISTS enso;"

echo "📦 Creando base de datos..."
psql -U postgres -c "CREATE DATABASE enso;"
