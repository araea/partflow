#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/dev/android/sdk}}"
TOOLS="${ANDROID_BUILD_TOOLS:-$SDK/build-tools/35.0.0}"
PLATFORM="${ANDROID_JAR:-$SDK/platforms/android-35/android.jar}"
AAPT2="${AAPT2:-$(command -v aapt2 || printf '%s/aapt2' "$TOOLS")}"
ALIGN="${ZIPALIGN:-$(command -v zipalign || printf '%s/zipalign' "$TOOLS")}"
SIGNER_JAR="${APKSIGNER_JAR:-$TOOLS/lib/apksigner.jar}"
D8_JAR="${D8_JAR:-$TOOLS/lib/d8.jar}"
KEY="${PARTFLOW_KEYSTORE:-$HOME/.local/share/partflow/signing.p12}"
KEY_PASSWORD_FILE="${PARTFLOW_KEY_PASSWORD_FILE:-$HOME/.local/share/partflow/signing-password}"
if [[ ! -f "$KEY" && ! -f "$KEY_PASSWORD_FILE" ]]; then
  umask 077
  mkdir -p "$(dirname "$KEY")" "$(dirname "$KEY_PASSWORD_FILE")"
  openssl rand -hex 24 > "$KEY_PASSWORD_FILE"
  keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -storepass:file "$KEY_PASSWORD_FILE" \
    -alias partflow -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=PartFlow Local App'
fi
mkdir -p build/classes build/dex build/deps
ZXING_VERSION=3.5.3
ZXING_JAR="build/deps/zxing-core-$ZXING_VERSION.jar"
verify_zxing() { printf '%s  %s\n' '8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82' "$1" | sha256sum --check --status; }
if ! verify_zxing "$ZXING_JAR"; then
  curl -fsSL --retry 2 "https://repo.maven.apache.org/maven2/com/google/zxing/core/$ZXING_VERSION/core-$ZXING_VERSION.jar" -o "$ZXING_JAR.tmp"
  verify_zxing "$ZXING_JAR.tmp" || { echo 'ZXing checksum mismatch' >&2; exit 1; }
  mv "$ZXING_JAR.tmp" "$ZXING_JAR"
fi
rm -f build/*.apk build/*.idsig
"$AAPT2" compile --dir src/res -o build/res.zip
"$AAPT2" link --manifest src/AndroidManifest.xml -I "$PLATFORM" -A src/assets -o build/unsigned.apk build/res.zip
find build/classes build/dex -type f -delete
javac --release 17 -encoding UTF-8 -cp "$PLATFORM:$ZXING_JAR" -d build/classes src/java/io/local/partflow/*.java
jar cf build/bytecode.jar -C build/classes .
java -cp "$D8_JAR" com.android.tools.r8.D8 --min-api 33 --lib "$PLATFORM" --output build/dex build/bytecode.jar "$ZXING_JAR"
( cd build/dex; zip -q ../unsigned.apk classes.dex )
"$ALIGN" -f 4 build/unsigned.apk build/aligned.apk
java -jar "$SIGNER_JAR" sign --ks "$KEY" --ks-key-alias partflow --ks-pass "file:$KEY_PASSWORD_FILE" --v4-signing-enabled false --out build/PartFlow.apk build/aligned.apk
java -jar "$SIGNER_JAR" verify --verbose build/PartFlow.apk
printf '\n%s/build/PartFlow.apk\n' "$PWD"
