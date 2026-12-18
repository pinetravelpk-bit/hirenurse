#!/usr/bin/env bash
# Force hirenurse.pk + www.hirenurse.pk to serve the HireNurse site (not another site on this server)
# and give them a valid Let's Encrypt certificate. Safe to re-run. Run as root:
#   curl -fsSL https://raw.githubusercontent.com/pinetravelpk-bit/hirenurse/main/deploy/fix.sh | bash
main() {
set -euo pipefail
DOMAIN="hirenurse.pk"; WEB_ROOT="/var/www/$DOMAIN"; APP_DIR="/opt/hirenurse"
CONF="/etc/nginx/sites-available/$DOMAIN"; LE="/etc/letsencrypt/live/$DOMAIN"
TS=$(date +%Y%m%d-%H%M%S)

echo "==> Backing up /etc/nginx to /root/nginx-backup-$TS"
cp -a /etc/nginx "/root/nginx-backup-$TS"

echo "==> Making sure the HireNurse build exists"
if [ ! -d "$APP_DIR/.git" ]; then
  apt-get update -y && apt-get install -y git rsync curl certbot python3-certbot-nginx
  git clone --depth 1 https://github.com/pinetravelpk-bit/hirenurse.git "$APP_DIR"
fi
command -v certbot >/dev/null || apt-get install -y certbot python3-certbot-nginx
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs
fi
bash "$APP_DIR/deploy/update.sh" --force
grep -q "HireNurse" "$WEB_ROOT/index.html" || { echo "!! Build missing in $WEB_ROOT"; exit 1; }

echo "==> Removing hirenurse.pk from other sites' nginx configs"
for f in /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf; do
  [ -e "$f" ] || continue
  real=$(readlink -f "$f")
  [ "$real" = "$CONF" ] && continue
  if grep -Eq 'server_name[^;]*(www\.)?hirenurse\.pk' "$real"; then
    echo "   - cleaning $real"
    sed -i -E '/server_name/ s/[[:space:]]+(www\.)?hirenurse\.pk\b//g; s/server_name[[:space:]]*;/server_name _;/' "$real"
  fi
done

write_conf() { # $1 = with_ssl (0/1)
  local acme='    location ^~ /.well-known/acme-challenge/ { root /var/www/hirenurse.pk; default_type text/plain; }'
  {
  echo "server { listen 80; listen [::]:80; server_name $DOMAIN www.$DOMAIN;"
  echo "$acme"
  if [ "$1" = 1 ]; then echo "    location / { return 301 https://$DOMAIN\$request_uri; } }"
  else echo "    root $WEB_ROOT; index index.html; location / { try_files \$uri \$uri/ =404; } }"; fi
  if [ "$1" = 1 ]; then
    local opts=""; [ -f /etc/letsencrypt/options-ssl-nginx.conf ] && opts="    include /etc/letsencrypt/options-ssl-nginx.conf;"
    echo "server { listen 443 ssl; listen [::]:443 ssl; server_name www.$DOMAIN;"
    echo "    ssl_certificate $LE/fullchain.pem; ssl_certificate_key $LE/privkey.pem;"; echo "$opts"
    echo "    return 301 https://$DOMAIN\$request_uri; }"
    echo "server { listen 443 ssl; listen [::]:443 ssl; server_name $DOMAIN;"
    echo "    ssl_certificate $LE/fullchain.pem; ssl_certificate_key $LE/privkey.pem;"; echo "$opts"
    # site settings (root, caching, headers, locations) from the repo config, minus its listen/server_name lines
    sed -n '/server_name hirenurse.pk;/,$p' "$APP_DIR/deploy/nginx.conf" | sed '1d;$d'
    echo "}"
  fi
  } > "$CONF"
  ln -sf "$CONF" "/etc/nginx/sites-enabled/$DOMAIN"
}

echo "==> Step 1: HTTP config + certificate"
mkdir -p "$WEB_ROOT/.well-known/acme-challenge"
write_conf 0
nginx -t && systemctl reload nginx
certbot certonly --webroot -w "$WEB_ROOT" -d "$DOMAIN" -d "www.$DOMAIN" --cert-name "$DOMAIN" \
  --non-interactive --agree-tos --register-unsafely-without-email --keep-until-expiring --expand

echo "==> Step 2: HTTPS config"
write_conf 1
bash "$APP_DIR/deploy/admin-setup.sh" >/dev/null 2>&1 || true
nginx -t && systemctl reload nginx
cat > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh <<'H'
#!/bin/sh
systemctl reload nginx
H
chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

cat > /etc/cron.d/hirenurse-deploy <<CRON
*/5 * * * * root bash $APP_DIR/deploy/update.sh >> /var/log/hirenurse-deploy.log 2>&1
CRON

echo "==> Checking"
T=$(curl -s --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" | grep -o '<title>[^<]*' | head -1 || true)
echo "   https://$DOMAIN title: $T"
case "$T" in *HireNurse*) echo "✅ hirenurse.pk now serves the HireNurse site with a valid certificate." ;;
  *) echo "!! Still not HireNurse. Send this output:"; nginx -T 2>/dev/null | grep -nE "server_name|listen|root |ssl_certificate " ;; esac
exit 0
}
main "$@"
