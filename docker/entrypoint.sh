#!/bin/sh
set -e

echo "Starting trd-wbot..."
echo "NODE_ENV: ${NODE_ENV}"
echo "PORT: ${PORT}"

exec "$@"
