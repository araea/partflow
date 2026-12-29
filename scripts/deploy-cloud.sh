#!/usr/bin/env bash
# Aliyun edge deployment for 顺码. Cloud-specific adaptation:
# - PWA served under /partflow/app/ with strict CSP, correct .webmanifest MIME and SW scope.
# - Versioned APK immutable for one year; latest.json revalidated and atomically replaced.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(grep -o 'android:versionName="[^"]*"' src/AndroidManifest.xml | head -1 | cut -d'"' -f2)
CODE=$(grep -o 'android:versionCode="[^"]*"' src/AndroidManifest.xml | head -1 | cut -d'"' -f2)
APK="build/PartFlow.apk"
test -f "$APK" || ./build.sh > /dev/null
SHA=$(sha256sum "$APK" | cut -d' ' -f1)
SIZE=$(stat -c %s "$APK")
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
cat > "$TMP" <<EOF
{
  "package": "io.local.partflow",
  "versionName": "${VERSION}",
  "versionCode": ${CODE},
  "size": ${SIZE},
  "sha256": "${SHA}"
}
EOF

ssh bot 'mkdir -p /var/www/partflow/web /var/www/partflow/staging/web'
scp -q "$APK" "bot:/var/www/partflow/staging/PartFlow-${VERSION}.apk"
scp -q "$TMP" bot:/var/www/partflow/staging/latest.json
scp -rq src/assets/. bot:/var/www/partflow/staging/web/
scp -q scripts/partflow.caddy bot:/etc/caddy/routes/37-partflow.caddy

ssh bot "set -e
  chmod 0640 /etc/caddy/routes/37-partflow.caddy
  chown root:caddy /etc/caddy/routes/37-partflow.caddy
  mv -f /var/www/partflow/staging/PartFlow-${VERSION}.apk /var/www/partflow/PartFlow-${VERSION}.apk
  rm -rf /var/www/partflow/web.old
  mv /var/www/partflow/web /var/www/partflow/web.old
  mv /var/www/partflow/staging/web /var/www/partflow/web
  rm -rf /var/www/partflow/web.old
  mv -f /var/www/partflow/staging/latest.json /var/www/partflow/latest.json
  chmod -R a+rX /var/www/partflow/web /var/www/partflow/latest.json /var/www/partflow/PartFlow-*.apk
  set -a; . /etc/caddy/edge.env; set +a
  caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
  systemctl reload caddy
"
echo "deployed ${VERSION} (${CODE}) sha256=${SHA}"
