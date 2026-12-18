#!/usr/bin/env bash
# Started by systemd (hirenurse-publish.path) when the admin panel asks to publish.
# Rebuilds the site with the saved admin data and records the result for the dashboard.
main() {
  local DATA="${HN_DATA:-/var/lib/hirenurse}" APP_DIR="/opt/hirenurse"
  local S="$DATA/publish-status.json" L="$DATA/publish.log" START; START=$(date +%s)
  rm -f "$DATA/publish.request"
  printf '{"state":"running","started":%s}\n' "$START" > "$S"
  : > "$L"
  if WAIT=1 bash "$APP_DIR/deploy/update.sh" --force >> "$L" 2>&1; then
    printf '{"state":"done","ok":true,"started":%s,"finished":%s}\n' "$START" "$(date +%s)" > "$S"
    echo "$START" > "$DATA/publish-lastok"
  else
    printf '{"state":"failed","ok":false,"started":%s,"finished":%s}\n' "$START" "$(date +%s)" > "$S"
  fi
  chown hnadmin:hnadmin "$S" "$L" "$DATA/publish-lastok" 2>/dev/null || true
  exit 0
}
main "$@"
