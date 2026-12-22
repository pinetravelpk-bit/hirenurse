#!/usr/bin/env bash
# Separate server logs for hirenurse.pk (run as root; safe to run again, update.sh runs it on every deploy):
#  - nginx access and error logs in /var/log/nginx/hirenurse.pk/ instead of the shared nginx logs
#  - daily rotation, kept 30 days (access) and 60 days (error), compressed
#  - the deploy log and the admin publish log are rotated too
# View them with: bash /opt/hirenurse/deploy/logs.sh
main() {
  set -uo pipefail
  local DOMAIN="hirenurse.pk" LOGDIR="/var/log/nginx/hirenurse.pk"
  local SITE="/etc/nginx/sites-available/hirenurse.pk" SNIP="/etc/nginx/snippets/hirenurse-logs.conf"
  local BACKUP="/root/hirenurse-nginx-before-logs.conf"

  mkdir -p "$LOGDIR" /etc/nginx/snippets
  chown root:adm "$LOGDIR" 2>/dev/null || true
  chmod 0755 "$LOGDIR"

  local NEWSNIP
  NEWSNIP=$(cat <<NGX
# hirenurse.pk own logs (managed by deploy/logs-setup.sh)
access_log $LOGDIR/access.log;
error_log $LOGDIR/error.log warn;
NGX
)
  local changed=0
  if [ ! -f "$SNIP" ] || [ "$(cat "$SNIP")" != "$NEWSNIP" ]; then printf '%s\n' "$NEWSNIP" > "$SNIP"; changed=1; fi

  # add the include to every server block of hirenurse.pk (HTTPS, HTTP redirect and www), right after server_name
  if [ -f "$SITE" ] && ! grep -q "hirenurse-logs.conf" "$SITE"; then
    cp -a "$SITE" "$BACKUP"
    awk -v inc="    include $SNIP;" '
      { print }
      /^[ \t]*server_name[^;]*hirenurse\.pk[^;]*;/ { print inc }
    ' "$BACKUP" > "$SITE"
    if grep -q "hirenurse-logs.conf" "$SITE"; then changed=1; else echo "[logs] no hirenurse.pk server_name found in $SITE"; cp -a "$BACKUP" "$SITE"; fi
  fi

  if [ "$changed" = 1 ]; then
    if nginx -t 2>/dev/null; then systemctl reload nginx && echo "[logs] nginx now writes to $LOGDIR"
    else
      echo "[logs] nginx test failed, restoring previous config"
      [ -f "$BACKUP" ] && cp -a "$BACKUP" "$SITE"
      nginx -t 2>/dev/null && systemctl reload nginx || true
    fi
  fi

  cat > /etc/logrotate.d/hirenurse <<ROT
# hirenurse.pk logs (managed by deploy/logs-setup.sh)
$LOGDIR/access.log {
    daily
    rotate 30
    missingok
    notifempty
    compress
    delaycompress
    dateext
    create 0640 www-data adm
    sharedscripts
    postrotate
        [ -s /run/nginx.pid ] && kill -USR1 "\$(cat /run/nginx.pid)" || true
    endscript
}
$LOGDIR/error.log {
    daily
    rotate 60
    missingok
    notifempty
    compress
    delaycompress
    dateext
    create 0640 www-data adm
    sharedscripts
    postrotate
        [ -s /run/nginx.pid ] && kill -USR1 "\$(cat /run/nginx.pid)" || true
    endscript
}
/var/log/hirenurse-deploy.log /var/lib/hirenurse/publish.log {
    weekly
    rotate 8
    missingok
    notifempty
    compress
    delaycompress
    copytruncate
}
ROT
  chmod 0644 /etc/logrotate.d/hirenurse
  if command -v logrotate >/dev/null && ! logrotate -d /etc/logrotate.d/hirenurse >/dev/null 2>&1; then
    echo "[logs] logrotate config check failed"
  fi
  echo "[logs] ready: bash /opt/hirenurse/deploy/logs.sh"
}
main "$@"
