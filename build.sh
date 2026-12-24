#!/bin/sh
# Compila l'APK. Su Ubuntu/Debian:
#   apt install default-jdk aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
set -e
cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
# scene3d.js si rigenera da src/ (serve Node): npm install && npm run scena
python3 tools/web.py   # versione web/iPhone in docs/
rm -rf build && mkdir -p build/classes
javac -nowarn --release 8 -classpath "$JAR" -d build/classes java/it/torri/contese/*.java
dalvik-exchange --dex --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S res -A www -I "$JAR" -0 arsc -F build/unsigned.apk
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
KEY=chiave-firma/torri.keystore
if [ ! -f $KEY ]; then
  mkdir -p chiave-firma
  keytool -genkeypair -keystore $KEY -storepass torricontese -keypass torricontese -alias torri \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Torri Contese"
fi
apksigner sign --ks $KEY --ks-pass pass:torricontese --out build/CastleCrack.apk build/aligned.apk
cp build/CastleCrack.apk update/CastleCrack.apk   # e' il file che il gioco scarica per aggiornarsi
echo "Fatto: build/CastleCrack.apk"
