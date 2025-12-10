#!/bin/sh
# Wait for MySQL to be ready, run migrations/seeds and start nodemon

set -e

DB_HOST=${DB_HOST:-mysql}
DB_PORT=${DB_PORT:-3306}
DB_USER=${DB_USER:-grocery_user}
DB_PASSWORD=${DB_PASSWORD:-grocery_password}

echo "Waiting for MySQL at ${DB_HOST}:${DB_PORT}..."
retries=0
max_retries=60
until mysqladmin ping -h"${DB_HOST}" -P"${DB_PORT}" -u"${DB_USER}" -p"${DB_PASSWORD}" --silent; do
  retries=$((retries+1))
  if [ "$retries" -ge "$max_retries" ]; then
    echo "MySQL did not become available after ${max_retries} attempts"
    exit 1
  fi
  sleep 1
done

echo "MySQL is up — running migrations and seeders..."

# Run migrations
npx sequelize-cli db:migrate || true

# Run seeders (non-fatal)
npx sequelize-cli db:seed:all || true

echo "Starting development server (nodemon)..."
npm run dev
