#!/usr/bin/env bash
# BandoSpot VPS first-time setup (Ubuntu/Debian as root).
# Usage on VPS: bash vps-bootstrap.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/BandoSpot}"
REPO_URL="${REPO_URL:-https://github.com/abdulrazaqjafar/BandoSpot.git}"
PM2_NAME="${PM2_NAME:-bandospot}"
DOMAIN="${DOMAIN:-bandospot.net}"
WWW_DOMAIN="${WWW_DOMAIN:-www.bandospot.net}"

log() { echo "[BandoSpot] $*"; }
die() { echo "[BandoSpot] ERROR: $*" >&2; exit 1; }

if [[ "$(id -u)" -ne 0 ]]; then
  die "Run as root (e.g. sudo bash $0)"
fi

log "1/8 — System packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq git curl build-essential nginx certbot python3-certbot-nginx ufw

if ! command -v node >/dev/null 2>&1 || [[ "$(node -p "process.versions.node.split('.')[0]")" -lt 20 ]]; then
  log "2/8 — Node.js 20"
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y -qq nodejs
else
  log "2/8 — Node already installed: $(node -v)"
fi

if ! command -v pm2 >/dev/null 2>&1; then
  log "3/8 — PM2"
  npm install -g pm2
else
  log "3/8 — PM2 already installed"
fi

log "4/8 — Clone or update repo at ${APP_DIR}"
mkdir -p "$(dirname "${APP_DIR}")"
if [[ -d "${APP_DIR}/.git" ]]; then
  git -C "${APP_DIR}" fetch origin main
  git -C "${APP_DIR}" checkout main
  git -C "${APP_DIR}" pull --ff-only origin main
else
  git clone "${REPO_URL}" "${APP_DIR}"
fi
git -C "${APP_DIR}" log -1 --oneline

log "5/8 — Environment file"
if [[ ! -f "${APP_DIR}/.env" ]]; then
  if [[ -f "${APP_DIR}/.env.example" ]]; then
    cp "${APP_DIR}/.env.example" "${APP_DIR}/.env"
  else
    die "No .env and no .env.example in ${APP_DIR}. Create .env manually (DATABASE_URL, AUTH_SECRET, …)."
  fi
  cat <<EOF

================================================================================
  STOP: Edit ${APP_DIR}/.env before continuing.

  Required at minimum:
    DATABASE_URL
    AUTH_SECRET
    APP_URL=https://${DOMAIN}
    SNIPPE_API_KEY / SNIPPE_WEBHOOK_SECRET (for mobile money)
    RADIUS_SERVER_IP=$(curl -4 -s ifconfig.me || echo "YOUR_VPS_PUBLIC_IP")
    ADMIN_EMAIL / NEW_ADMIN_PASS

  Then run again:  bash ${APP_DIR}/scripts/vps-bootstrap.sh
================================================================================

EOF
  exit 2
fi

log "6/8 — Install, admin user, build"
cd "${APP_DIR}"
npm ci
npm run admin:ensure
npm run build

log "7/8 — PM2"
if [[ -f "${APP_DIR}/ecosystem.config.cjs" ]]; then
  pm2 startOrReload "${APP_DIR}/ecosystem.config.cjs" --update-env
else
  if pm2 describe "${PM2_NAME}" >/dev/null 2>&1; then
    pm2 restart "${PM2_NAME}"
  else
    pm2 start npm --name "${PM2_NAME}" --cwd "${APP_DIR}" -- start
  fi
fi
pm2 save
pm2 startup systemd -u root --hp /root 2>/dev/null | tail -1 | bash || true
pm2 save

if ! curl -sf -o /dev/null -I http://127.0.0.1:3000; then
  die "Next.js is not responding on :3000 — check: pm2 logs ${PM2_NAME}"
fi
log "Next.js OK on http://127.0.0.1:3000"

log "8/8 — Nginx reverse proxy"
NGINX_SITE="/etc/nginx/sites-available/bandospot"
cat > "${NGINX_SITE}" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN} ${WWW_DOMAIN};

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
NGINX
ln -sf "${NGINX_SITE}" /etc/nginx/sites-enabled/bandospot
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

log "Firewall (SSH + web + RADIUS UDP)"
ufw allow OpenSSH || ufw allow 22/tcp || true
ufw allow 80/tcp || true
ufw allow 443/tcp || true
ufw allow 1812/udp || true
ufw allow 1813/udp || true
ufw --force enable || true

log "FreeRADIUS status (informational)"
systemctl is-active freeradius 2>/dev/null || systemctl is-active radiusd 2>/dev/null || log "FreeRADIUS not active — fix separately for MikroTik UDP"

cat <<EOF

================================================================================
  Bootstrap done.

  HTTP:  http://${DOMAIN}  (after DNS A record → this server IP)

  HTTPS (run once DNS works):
    certbot --nginx -d ${DOMAIN} -d ${WWW_DOMAIN}

  Deploy updates later:
    bash ${APP_DIR}/scripts/vps-deploy.sh

  Super admin: set ADMIN_EMAIL in .env, run npm run admin:ensure, pm2 restart ${PM2_NAME}
  Then login at /login and open /dashboard/admin

  Logs: pm2 logs ${PM2_NAME}
================================================================================
EOF