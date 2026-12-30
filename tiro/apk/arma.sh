#!/bin/bash
# Arma tiro/apk/camboya-en-peligro.apk. Uso: apk/arma.sh [https://direccion-del-servidor/]
set -e; cd "$(dirname "$0")"
S=~/Library/Android/sdk; B=$S/build-tools/35.0.0; J=$S/platforms/android-35/android.jar
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home; export PATH=$JAVA_HOME/bin:$PATH
[ -n "$1" ] && sed -i '' "s#<string name=\"servidor\">[^<]*#<string name=\"servidor\">$1#" res/values/valores.xml
rm -rf obra; mkdir -p obra/clases obra/gen obra/dex
$B/aapt2 compile --dir res -o obra/res.zip
$B/aapt2 link -I $J --manifest AndroidManifest.xml --java obra/gen -o obra/base.apk obra/res.zip
javac -nowarn --release 11 -cp $J -d obra/clases $(find src obra/gen -name '*.java') 2>&1 | grep -v "^Note\|deprecat" || true
$B/d8 --release --min-api 26 --lib $J --output obra/dex $(find obra/clases -name '*.class')
(cd obra/dex && zip -q ../base.apk classes.dex); $B/zipalign -f -p 4 obra/base.apk obra/alineada.apk
if [ ! -f firma.jks ]; then umask 077; openssl rand -hex 16 > firma.clave; keytool -genkeypair -keystore firma.jks -storepass:file firma.clave -alias camboya -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Camboya en peligro" 2>/dev/null; fi
$B/apksigner sign --ks firma.jks --ks-pass file:firma.clave --out camboya-en-peligro.apk obra/alineada.apk
$B/apksigner verify --verbose camboya-en-peligro.apk | grep -i "verif\|v2\|v3"; $B/aapt2 dump badging camboya-en-peligro.apk | grep "package:\|sdkV\|targetSdk\|launchable\|uses-permission"; ls -la camboya-en-peligro.apk | awk '{print $5" bytes"}'; rm -rf obra
