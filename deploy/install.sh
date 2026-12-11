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

echo "==> Configuring nginx"
cp "$APP_DIR/deploy/nginx.conf" "/etc/nginx/sites-available/${DOMAIN}"
ln -sf "/etc/nginx/sites-available/${DOMAIN}" "/etc/nginx/sites-enabled/${DOMAIN}"
# Other sites already on this server are left untouched; this config only answers for hirenurse.pk / www.hirenurse.pk.
if ! nginx -t; then echo "!! nginx config test failed — removing hirenurse.pk config so existing sites keep working"; rm -f "/etc/nginx/sites-enabled/${DOMAIN}"; exit 1; fi
systemctl enable nginx; systemctl reload nginx || systemctl start nginx

if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow OpenSSH; ufw allow 'Nginx Full'; fi

echo "==> HTTPS certificate (Let's Encrypt)"
certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect --keep-until-expiring \
  || echo "!! Certbot failed — check that DNS A records for $DOMAIN and www.$DOMAIN point to this server, then re-run this script."
systemctl reload nginx

echo "==> Auto-deploy: check GitHub every 5 minutes"
cat > /etc/cron.d/hirenurse-deploy <<CRON
*/5 * * * * root bash $APP_DIR/deploy/update.sh >> /var/log/hirenurse-deploy.log 2>&1
CRON

echo
echo "✅ Done. Visit https://${DOMAIN}"
