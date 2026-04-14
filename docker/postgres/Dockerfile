FROM postgres:15

# Copiamos el script dentro de la imagen
COPY ./scripts/reset-db.sh /usr/local/bin/reset-db.sh

# Le damos permisos dentro de la imagen (no depende del host)
RUN chmod +x /usr/local/bin/reset-db.sh
