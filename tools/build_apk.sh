#!/usr/bin/env bash
# Build the Android app: the course files plus one Java class, signed, in one APK.
#
#   tools/build_apk.sh <build-tools dir> <android.jar> <keystore> <out.apk>
#
# Build tools and android.jar come from Google's repository
# (https://dl.google.com/android/repository/), JDK 17 or later must be on the PATH.
# KEY_PASS holds the keystore password. Keep the keystore out of this repository:
# only an APK signed with the same key can update an installed app.
# First time: keytool -genkeypair -keystore ug.p12 -alias ug -keyalg RSA -keysize 3072 \
#             -validity 20000 -dname CN=UltimaGerman -storepass "$KEY_PASS"
set -euo pipefail
export BT=$(realpath "$1") JAR=$(realpath "$2") KEY=$(realpath "$3") OUT=$(realpath -m "$4") KEY_PASS
: "${KEY_PASS:?set KEY_PASS}"
R=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT

mkdir -p "$T/assets/www" "$T/gen" "$T/cls" "$T/dex"
cp -r "$R"/{index.html,icon.svg,css,js,data,audio,img,fonts,vendor} "$T/assets/www/"

"$BT/aapt2" compile --dir "$R/android/res" -o "$T/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest "$R/android/AndroidManifest.xml" -A "$T/assets" \
  --min-sdk-version 26 --target-sdk-version 36 \
  --version-code "$(date -u +%y%m%d%H)" --version-name "$(date -u +%Y.%-m.%-d)" \
  -0 mp3 -0 jpg -0 woff2 --java "$T/gen" -o "$T/app.apk" "$T/res.zip"

javac -Xlint:all,-options,-deprecation -source 17 -target 17 -classpath "$JAR" -d "$T/cls" \
  $(find "$R/android/src" "$T/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$T/dex" $(find "$T/cls" -name '*.class')
(cd "$T/dex" && zip -q "$T/app.apk" classes.dex)

mkdir -p "$(dirname "$OUT")"
"$BT/zipalign" -f -p 4 "$T/app.apk" "$T/aligned.apk"
"$BT/apksigner" sign --ks "$KEY" --ks-pass env:KEY_PASS --out "$OUT" "$T/aligned.apk"
rm -f "$OUT.idsig"
"$BT/apksigner" verify "$OUT" && ls -l "$OUT"
