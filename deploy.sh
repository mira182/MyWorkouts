#!/usr/bin/env bash
# Switches the running app between master and a branch build. Run it on the NAS, in the folder
# that holds docker-compose.registry.yaml and .env.
#
#   ./deploy.sh claude/some-branch   try a branch (its GitHub build must have finished)
#   ./deploy.sh master               go back to master
#   ./deploy.sh                      show what is running
#
# The database stays the same in both directions and is backed up before every switch.
set -euo pipefail

cd "$(dirname "$0")"

COMPOSE_FILE=docker-compose.registry.yaml
IMAGE_PREFIX=ghcr.io/mira182/myworkouts
BACKUP_DIR=${BACKUP_DIR:-/volume2/Apps/MyWorkouts/backups}

if [ $# -eq 0 ]; then
  docker ps --filter name=myworkouts- --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}'
  exit 0
fi

[ -f .env ] || { echo "No .env in $PWD. Run this where the app's .env is." >&2; exit 1; }

if [ "$1" = master ]; then tag=latest; else tag=${1//\//-}; fi

# Pull first: if the branch has no images, nothing has been changed yet.
docker pull "$IMAGE_PREFIX-backend:$tag"
docker pull "$IMAGE_PREFIX-frontend:$tag"

mkdir -p "$BACKUP_DIR"
backup="$BACKUP_DIR/my_workouts-$(date +%Y%m%d-%H%M%S).dump"
docker exec myworkouts-postgres sh -c 'pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB"' > "$backup.part"
mv "$backup.part" "$backup"
echo "Database backed up to $backup"

# Remember the choice, so that a later "docker compose up" keeps the same version.
if grep -q '^APP_TAG=' .env; then
  sed -i "s|^APP_TAG=.*|APP_TAG=$tag|" .env
else
  # .env may not end with a newline.
  [ -z "$(tail -c 1 .env)" ] || echo >> .env
  echo "APP_TAG=$tag" >> .env
fi

# Stay in the compose project the containers were created in, whatever folder that was.
project=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' myworkouts-backend 2>/dev/null || true)
APP_TAG=$tag docker compose ${project:+-p "$project"} -f "$COMPOSE_FILE" up -d --no-deps myworkouts-backend myworkouts-frontend

echo "Now running: $1"
