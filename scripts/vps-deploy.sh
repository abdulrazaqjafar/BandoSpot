#!/usr/bin/env bash
# BandoSpot VPS update after git push. Usage: bash vps-deploy.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/BandoSpot}"
PM2_NAME="${PM2_NAME:-bandospot}"

[[ "$(id -u)" -eq 0 ]] || { echo "Run as root"; exit 1; }
[[ -d "${APP_DIR}/.git" ]] || { echo "Missing ${APP_DIR}"; exit 1; }

cd "${APP_DIR}"
git fetch origin main
git pull --ff-only origin main
git log -1 --oneline
npm ci
npm run admin:ensure
npm run build
if [[ -f "${APP_DIR}/ecosystem.config.cjs" ]]; then
  pm2 startOrReload "${APP_DIR}/ecosystem.config.cjs" --update-env
else
  pm2 restart "${PM2_NAME}"
fi
echo "Deploy complete. pm2 logs ${PM2_NAME}"