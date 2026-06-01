#!/bin/sh
set -e

# Iniciar el servidor Ollama en segundo plano
ollama serve &

# Esperar a que el servidor esté listo
sleep 3

# Descargar el modelo automáticamente
ollama pull phi3:mini
ollama pull nomic-embed-text

# Mantener el contenedor vivo
tail -f /dev/null
