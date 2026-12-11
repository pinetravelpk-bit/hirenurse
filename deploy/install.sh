#!/usr/bin/env bash
# HireNurse.pk — one-time server setup for Ubuntu (run as root in the Hostinger web console):
#   curl -fsSL https://raw.githubusercontent.com/pinetravelpk-bit/hirenurse/main/deploy/install.sh | bash
set -euo pipefail
DOMAIN="hirenurse.pk"
REPO="https://github.com/pinetravelpk-bit/hirenurse.git"
BRANCH="${BRANCH:-main}"
APP_DIR="/opt/hirenurse"
WEB_ROOT="/var/www/${DOMAIN}"
export DEBIAN_FRONTEND=noninteractive

echo "==> Installing packages"
apt-get update -y
apt-get install -y nginx git curl ca-certificates rsync certbot python3-certbot-nginx

echo "==> Node.js (>= 20.9 required)"
need_node() { ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; }
if need_node; then apt-get install -y nodejs npm || true; fi
if need_node; then curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs; fi
node -v; npm -v


echo "==> Fetching site source"
if [ -d "$APP_DIR/.git" ]; then git -C "$APP_DIR" fetch --depth 1 origin "$BRANCH" && git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else rm -rf "$APP_DIR"; git clone --depth 1 -b "$BRANCH" "$REPO" "$APP_DIR"; fi

echo "==> Building and publishing"
bash "$APP_DIR/deploy/update.sh" --force

echo "==> nginx + HTTPS for hirenurse.pk (other sites stay as they are)"
bash "$APP_DIR/deploy/fix.sh"

echo
echo "✅ Done. Visit https://${DOMAIN}"
