#!/usr/bin/env bash
# Pull the latest commit and rebuild the static site if anything changed. Use --force to always rebuild.
# (Wrapped in main() so bash has read the whole file before git updates it.)
main() {
  set -euo pipefail
  local APP_DIR="/opt/hirenurse" WEB_ROOT="/var/www/hirenurse.pk" BRANCH="${BRANCH:-main}"
  exec 9>/tmp/hirenurse-deploy.lock; flock -n 9 || exit 0
  cd "$APP_DIR"
  local OLD NEW; OLD=$(git rev-parse HEAD)
  git fetch --depth 1 origin "$BRANCH" -q && git reset --hard "origin/$BRANCH" -q
  NEW=$(git rev-parse HEAD)
  if [ "$OLD" = "$NEW" ] && [ "${1:-}" != "--force" ] && [ -f "$WEB_ROOT/index.html" ]; then exit 0; fi
  echo "[$(date -Is)] deploying $NEW"
  npm ci --no-audit --no-fund || npm install --no-audit --no-fund
  npm run build
  mkdir -p "$WEB_ROOT"
  rsync -a --delete out/ "$WEB_ROOT/"
  chown -R www-data:www-data "$WEB_ROOT"
  echo "[$(date -Is)] deployed $NEW"
  exit 0
}
main "$@"
