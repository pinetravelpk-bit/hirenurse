#!/usr/bin/env bash
# Read the hirenurse.pk server logs.
#   bash /opt/hirenurse/deploy/logs.sh            summary of today (visits, top pages, errors, bots)
#   bash /opt/hirenurse/deploy/logs.sh live       follow visits as they happen (Ctrl+C to stop)
#   bash /opt/hirenurse/deploy/logs.sh errors     last 50 nginx errors
#   bash /opt/hirenurse/deploy/logs.sh 404        most requested missing pages
#   bash /opt/hirenurse/deploy/logs.sh bots       visits by Googlebot, Bingbot and AI crawlers
#   bash /opt/hirenurse/deploy/logs.sh deploy     last 40 lines of the deploy log
#   bash /opt/hirenurse/deploy/logs.sh admin      last 50 lines of the admin panel service
D=/var/log/nginx/hirenurse.pk; A="$D/access.log"; E="$D/error.log"
[ -f "$A" ] || { echo "No log yet at $A. Run: sudo bash /opt/hirenurse/deploy/logs-setup.sh"; exit 1; }
# today's lines only (nginx combined format: [22/Dec/2026:10:00:00 +0500])
today() { grep -F "[$(date +%d/%b/%Y):" "$A"; }
pages() { awk '{print $7}' | grep -vE '^/(_next|images|icons|media|api)/|\.(css|js|webp|png|jpg|svg|ico|woff2?|json|txt|xml|webmanifest)$' ; }
case "${1:-}" in
  live)   tail -F "$A" ;;
  errors) tail -n 50 "$E" ;;
  404)    awk '$9==404 {print $7}' "$A" | sort | uniq -c | sort -rn | head -30 ;;
  bots)   grep -oiE 'Googlebot|Google-InspectionTool|bingbot|GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|PerplexityBot|Applebot|YandexBot|DuckDuckBot|facebookexternalhit' "$A" | sort | uniq -c | sort -rn ;;
  deploy) tail -n 40 /var/log/hirenurse-deploy.log ;;
  admin)  journalctl -u hirenurse-admin -n 50 --no-pager ;;
  *)
    echo "== hirenurse.pk today ($(date +%d/%b/%Y)) =="
    echo "Requests:        $(today | wc -l)"
    echo "Unique visitors: $(today | grep -viE 'bot|crawl|spider' | awk '{print $1}' | sort -u | wc -l) (by IP, bots left out)"
    echo "Server errors:   $(today | awk '$9>=500' | wc -l)    Not found (404): $(today | awk '$9==404' | wc -l)"
    echo; echo "-- Top pages --"; today | grep -viE 'bot|crawl|spider' | awk '$9==200' | pages | sort | uniq -c | sort -rn | head -15
    echo; echo "-- Search and AI crawlers (today) --"; today | grep -oiE 'Googlebot|bingbot|GPTBot|OAI-SearchBot|ClaudeBot|PerplexityBot|Applebot' | sort | uniq -c | sort -rn
    echo; echo "-- Last 5 nginx errors --"; tail -n 5 "$E" 2>/dev/null
    echo; echo "More: logs.sh live | errors | 404 | bots | deploy | admin" ;;
esac
