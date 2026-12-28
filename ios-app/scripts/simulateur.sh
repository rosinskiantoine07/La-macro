#!/bin/bash
# Construit l'app pour le simulateur iPhone, l'ouvre et photographie les écrans principaux dans captures/.
# Utilisé par GitHub (.github/workflows/ios.yml) et Codemagic (codemagic.yaml). Sur un Mac, après « npm run sync ».
set -eo pipefail
cd "$(dirname "$0")/../.."
tmp="${RUNNER_TEMP:-$(mktemp -d)}"
(
cd ios-app/ios/App
xcodebuild -version
if ! xcodebuild -project App.xcodeproj -scheme App -configuration Debug \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath "$tmp/dd" \
    CODE_SIGNING_ALLOWED=NO build > "$tmp/xcodebuild.log" 2>&1; then
  grep -E 'error:' "$tmp/xcodebuild.log" | sort -u | head -10 | while read -r l; do echo "::error::$l"; done
  tail -80 "$tmp/xcodebuild.log"
  exit 1
fi
)
mkdir -p captures
app="$tmp/dd/Build/Products/Debug-iphonesimulator/App.app"
# Réservé à cette copie de simulateur : faux compte et faux serveur pour voir les écrans connectés
sed -i '' 's|<script defer src="native.js|<script src="capture.js"></script>&|' "$app/public/index.html"
grep -q 'src="capture.js"' "$app/public/index.html"
for famille in ${FAMILLES:-iPhone iPad}; do
  id=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
d = json.load(sys.stdin)["devices"]
l = [x for r in sorted(d, reverse=True) if ".iOS-" in r for x in d[r] if x["name"].startswith(sys.argv[1])]
l.sort(key=lambda x: ("Pro Max" not in x["name"], "13-inch" not in x["name"]))
print(l[0]["udid"])' "$famille")
  xcrun simctl bootstatus "$id" -b > /dev/null
  xcrun simctl uninstall "$id" fr.lamacro.app 2>/dev/null || true
  for ecran in bienvenue jour repas courses muscu; do
    { echo "const ECRAN = '$ecran';"; cat ios-app/scripts/capture.js; } > "$app/public/capture.js"
    xcrun simctl install "$id" "$app"
    journal="$PWD/captures/$famille-$ecran.log"
    xcrun simctl launch --stdout="$journal" --stderr="$journal" "$id" fr.lamacro.app
    sleep 20
    xcrun simctl io "$id" screenshot "captures/$famille-$ecran.png"
    # liste lue en entier avant de chercher : « | grep -q » coupait le tuyau et faisait croire que l'app s'était fermée
    liste=$(xcrun simctl spawn "$id" launchctl list)
    if ! grep -q fr.lamacro.app <<< "$liste"; then
      echo "::error::L'app s'est fermée sur $famille, écran $ecran"; cat "$journal"; exit 1
    fi
    echo "== Messages de l'app ($famille, $ecran)"; cat "$journal" || true
    erreurs=$(grep -ciE '\[error\]|uncaught' "$journal" || true)
    echo "::notice::$famille $ecran : ouverte, $erreurs ligne(s) d'erreur"
  done
  xcrun simctl shutdown "$id"
done
