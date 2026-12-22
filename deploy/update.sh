#!/usr/bin/env bash
# Pull the latest commit and rebuild the static site if anything changed. Use --force to always rebuild.
# (Wrapped in main() so bash has read the whole file before git updates it.)
main() {
  set -euo pipefail
  local APP_DIR="/opt/hirenurse" WEB_ROOT="/var/www/hirenurse.pk" BRANCH="${BRANCH:-main}"
  exec 9>/tmp/hirenurse-deploy.lock
  if [ -n "${WAIT:-}" ]; then flock -w 1200 9; else flock -n 9 || exit 0; fi
  cd "$APP_DIR"
  local OLD NEW; OLD=$(git rev-parse HEAD)
  git fetch --depth 1 origin "$BRANCH" -q && git reset --hard "origin/$BRANCH" -q
  NEW=$(git rev-parse HEAD)
  if [ "$OLD" = "$NEW" ] && [ "${1:-}" != "--force" ] && [ -f "$WEB_ROOT/index.html" ]; then
    # install the admin panel once if it is missing (first run after it was added)
    [ -f /etc/systemd/system/hirenurse-admin.service ] || bash "$APP_DIR/deploy/admin-setup.sh" || true
    exit 0
  fi
  echo "[$(date -Is)] deploying $NEW"
  # reinstall packages only when the lockfile changed
  local LH; LH=$(cat package.json package-lock.json 2>/dev/null | sha256sum | cut -c1-16)
  if [ ! -d node_modules ] || [ "$(cat node_modules/.hn-lock 2>/dev/null)" != "$LH" ]; then
    npm ci --no-audit --no-fund || npm install --no-audit --no-fund
    echo "$LH" > node_modules/.hn-lock
  fi
  npm run build
  mkdir -p "$WEB_ROOT"
  rsync -a --delete out/ "$WEB_ROOT/"
  chown -R www-data:www-data "$WEB_ROOT"
  echo "[$(date -Is)] deployed $NEW"
  # admin panel service, publish trigger and nginx proxy (never blocks a deploy)
  bash "$APP_DIR/deploy/admin-setup.sh" || echo "[admin] setup failed, site deploy is fine"
  # separate hirenurse.pk nginx logs and log rotation (never blocks a deploy)
  bash "$APP_DIR/deploy/logs-setup.sh" || echo "[logs] setup failed, site deploy is fine"
  exit 0
}
main "$@"
