#!/bin/sh
# Regenera el certificado autofirmado y el vhost de Nginx Proxy Manager.
# Ejecutar en el homelab con sudo. No se versiona la clave privada.
set -e

DIR=/home/reximon/infra/npm/data/custom_ssl/lifestyle
mkdir -p "$DIR"

openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout "$DIR/privkey.pem" \
  -out "$DIR/fullchain.pem" \
  -subj "/CN=lifestyle.reximon.lab" \
  -addext "subjectAltName=DNS:lifestyle.reximon.lab"

chmod 600 "$DIR/privkey.pem"
chmod 644 "$DIR/fullchain.pem"

docker exec npm nginx -t
docker exec npm nginx -s reload
