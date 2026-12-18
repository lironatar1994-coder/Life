#!/usr/bin/env bash
set -euo pipefail
base=/opt/life
rel=$PWD
[[ $rel == "$base"/releases/* && -f dist/index.html ]]
exec 9>"$base/deploy.lock"
flock -n 9
site=/etc/nginx/sites-available/lawebs.co.il.conf
snippet=/etc/nginx/snippets/life.conf
unit=/etc/systemd/system/life.service
id life >/dev/null 2>&1 || useradd --system --home-dir /var/lib/life --shell /usr/sbin/nologin life
# Locked, script-free runtime dependencies for Web Push. Install before switching releases.
npm ci --omit=dev --ignore-scripts --no-audit --no-fund --fetch-retries=2
runuser -u life -- env TZ=Asia/Jerusalem node --experimental-strip-types --test tests/*.test.mjs
prev=$(readlink -f "$base/current" || true)
if [[ ! -d "$prev" ]]; then
  prev=''
  [[ ! -e $snippet && ! -e $unit && -z $(ss -H -lnt 'sport = :4186') ]]
fi
backup="$base/backups/${rel##*/}"
install -d -m 700 "$backup"
cp -p "$site" "$backup/site"
if [[ -f /var/lib/life/life.sqlite ]]; then
  sqlite3 /var/lib/life/life.sqlite ".backup '$backup/life.sqlite'"
fi
rollback() {
  trap - ERR
  set +e
  cp -p "$backup/site" "$site"
  if [[ -n $prev ]]; then
    ln -sfn "$prev" "$base/current"
    install -m644 "$prev/deploy/life.conf" "$snippet"
    install -m644 "$prev/deploy/life.service" "$unit"
    systemctl daemon-reload
    systemctl restart life
  else
    systemctl disable --now life
    rm -f "$unit" "$snippet" "$base/current"
    systemctl daemon-reload
  fi
  nginx -t && systemctl reload nginx
  exit 1
}
trap rollback ERR
install -m644 deploy/life.conf "$snippet"
install -m644 deploy/life.service "$unit"
grep -qF "include $snippet;" "$site" || sed -i '/^ *server_name lawebs\.co\.il;$/a\    include /etc/nginx/snippets/life.conf;' "$site"
grep -qF "include $snippet;" "$site"
nginx -t
ln -sfn "$rel" "$base/current"
systemctl daemon-reload
systemctl enable life
systemctl restart life
curl -fsS --retry 5 --retry-connrefused --retry-delay 1 http://127.0.0.1:4186/api/state
systemctl reload nginx
sleep 1
curl -fsS --resolve lawebs.co.il:443:127.0.0.1 https://lawebs.co.il/life/revision.txt | cmp - dist/revision.txt
curl -fsS https://lawebs.co.il/life/api/state | grep -q '"user":null'
echo "Life deployed: $rel"
