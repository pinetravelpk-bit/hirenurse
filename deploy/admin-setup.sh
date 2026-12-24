#!/usr/bin/env bash
# Installs or updates the HireNurse admin panel on the server. Safe to re-run; called by update.sh.
#  - system user hnadmin, data folder /var/lib/hirenurse (kept outside the git checkout)
#  - systemd: hirenurse-admin (Node server on a unix socket) and a publish trigger
#  - nginx: /admin, /api/ and /media/ are passed to the admin server
main() {
  set -euo pipefail
  local APP_DIR="/opt/hirenurse" DATA="/var/lib/hirenurse" DOMAIN="hirenurse.pk"
  local SITE="/etc/nginx/sites-available/hirenurse.pk" SNIP="/etc/nginx/snippets/hirenurse-admin.conf"
  local NODE; NODE=$(command -v node)

  id hnadmin >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /nonexistent --shell /usr/sbin/nologin hnadmin
  mkdir -p "$DATA/uploads"
  mkdir -p "$DATA/private/nurse-docs"
  chown -R hnadmin:hnadmin "$DATA"; chmod 750 "$DATA"; chmod 700 "$DATA/private"
  if [ ! -s "$DATA/users.json" ] && [ ! -s "$DATA/SETUP-CODE.txt" ]; then
    head -c 9 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$DATA/SETUP-CODE.txt"
    chown hnadmin:hnadmin "$DATA/SETUP-CODE.txt"; chmod 600 "$DATA/SETUP-CODE.txt"
    echo "[admin] setup code created: run  cat $DATA/SETUP-CODE.txt"
  fi

  local changed=0 tmp
  put() { # put <path> : writes stdin to path if different
    tmp=$(mktemp); cat > "$tmp"
    if ! cmp -s "$tmp" "$1"; then mv "$tmp" "$1"; chmod 644 "$1"; changed=1; else rm -f "$tmp"; fi
  }
  put /etc/systemd/system/hirenurse-admin.service <<UNIT
[Unit]
Description=HireNurse.pk admin panel
After=network.target

[Service]
User=hnadmin
Group=hnadmin
# read the hirenurse.pk nginx logs for the Server logs page
SupplementaryGroups=adm
Environment=HN_DATA=$DATA
Environment=HN_SOCKET=/run/hirenurse-admin/admin.sock
RuntimeDirectory=hirenurse-admin
RuntimeDirectoryMode=0755
ExecStart=$NODE $APP_DIR/admin/server.mjs
Restart=always
RestartSec=3
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
UNIT
  put /etc/systemd/system/hirenurse-publish.service <<UNIT
[Unit]
Description=HireNurse.pk publish (rebuild site with admin changes)

[Service]
Type=oneshot
Environment=HN_DATA=$DATA
ExecStart=/bin/bash $APP_DIR/deploy/publish.sh
TimeoutStartSec=1800
UNIT
  put /etc/systemd/system/hirenurse-publish.path <<UNIT
[Unit]
Description=Watch for HireNurse.pk publish requests

[Path]
PathExists=$DATA/publish.request
Unit=hirenurse-publish.service

[Install]
WantedBy=multi-user.target
UNIT
  [ "$changed" = 1 ] && systemctl daemon-reload
  systemctl enable --now hirenurse-publish.path >/dev/null 2>&1 || true
  systemctl enable hirenurse-admin.service >/dev/null 2>&1 || true
  # restart the admin server when its code changed
  local H; H=$(cat "$APP_DIR"/admin/*.mjs "$APP_DIR"/lib/*.mjs | sha256sum | cut -c1-16)
  if [ "$changed" = 1 ] || [ "$(cat /var/lib/hirenurse-admin.hash 2>/dev/null)" != "$H" ] || ! systemctl is-active -q hirenurse-admin; then
    systemctl restart hirenurse-admin && echo "$H" > /var/lib/hirenurse-admin.hash
  fi

  # nginx: proxy /admin, /api/ and /media/ to the admin server
  mkdir -p /etc/nginx/snippets
  changed=0
  put "$SNIP" <<'NGX'
# HireNurse.pk admin panel and API (managed by deploy/admin-setup.sh)
location ^~ /admin {
    proxy_pass http://unix:/run/hirenurse-admin/admin.sock;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    add_header X-Robots-Tag "noindex, nofollow" always;
}
location ^~ /api/ {
    client_max_body_size 9m;
    proxy_pass http://unix:/run/hirenurse-admin/admin.sock;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
}
location ^~ /media/ {
    proxy_pass http://unix:/run/hirenurse-admin/admin.sock;
    proxy_set_header Host $host;
}
NGX
  if [ -f "$SITE" ] && ! grep -q "hirenurse-admin.conf" "$SITE"; then
    cp -a "$SITE" "/root/hirenurse-nginx-before-admin.conf"
    # add the include to the HTTPS server block of hirenurse.pk (the one with listen 443 and server_name hirenurse.pk;)
    awk -v inc="    include $SNIP;" '
      /server[ \t]*\{/ { inblk=1; has443=0; done=0 }
      inblk && /listen[^;]*443/ { has443=1 }
      { print }
      inblk && has443 && !done && !added && /server_name[ \t]+hirenurse\.pk;/ { print inc; done=1; added=1 }
    ' "/root/hirenurse-nginx-before-admin.conf" > "$SITE"
    if grep -q "hirenurse-admin.conf" "$SITE"; then changed=1; else echo "[admin] could not find the HTTPS block in $SITE"; fi
  fi
  if [ "$changed" = 1 ]; then
    if nginx -t 2>/dev/null; then systemctl reload nginx; echo "[admin] nginx updated"
    else
      echo "[admin] nginx test failed, restoring previous config"
      [ -f /root/hirenurse-nginx-before-admin.conf ] && cp -a /root/hirenurse-nginx-before-admin.conf "$SITE"
      nginx -t 2>/dev/null && systemctl reload nginx || true
    fi
  fi
  echo "[admin] ready: https://$DOMAIN/admin/"
  # separate hirenurse.pk nginx logs and rotation (runs here so the first deploy picks it up)
  bash "$APP_DIR/deploy/logs-setup.sh" || echo "[logs] setup failed"
}
main "$@"
