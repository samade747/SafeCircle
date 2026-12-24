#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p build/classes
: "${BT:?Set BT to Android build-tools 35 directory}" "${ANDROID_JAR:?Set ANDROID_JAR to API 35 android.jar}" "${ECJ:?Set ECJ to Eclipse compiler jar}"
java -jar "$ECJ" -proc:none -1.8 -bootclasspath "$ANDROID_JAR:$BT/core-lambda-stubs.jar" -d build/classes Main.java Walk.java
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -o build/base.apk
"$BT/d8" --min-api 28 --lib "$ANDROID_JAR" --output build build/classes/family/safecircle/companion/*.class
(cd build && zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
if [ ! -f build/debug.jks ]; then keytool -genkeypair -keystore build/debug.jks -alias pilot -storepass android -keypass android -dname 'CN=SafeCircle Pilot' -keyalg RSA -validity 1800; fi
"$BT/apksigner" sign --ks build/debug.jks --ks-pass pass:android --out build/SafeCircle-pilot.apk build/aligned.apk
"$BT/apksigner" verify --verbose build/SafeCircle-pilot.apk
