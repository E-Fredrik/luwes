#!/bin/bash
# Builds Luwes.app from the Swift files here and the website files one folder up.
# "./build-app.sh debug" makes a separate Luwes-debug.app for tests.
set -euo pipefail
cd "$(dirname "$0")"
MODE="${1:-release}"
APP="Luwes.app"; [ "$MODE" = debug ] && APP="Luwes-debug.app"
VERSION=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' ../.claude-plugin/plugin.json)

swift build -c "$MODE"
rm -rf "$APP"
WEB="$APP/Contents/Resources/web"
mkdir -p "$APP/Contents/MacOS" "$WEB/skills/luwes/scripts" "$WEB/vendor"
cp ".build/$MODE/Luwes" "$APP/Contents/MacOS/Luwes"
cp icon/Luwes.icns "$APP/Contents/Resources/"
cp ../{index.html,style.css,icon.svg,app.mjs,files.mjs,i18n.mjs} "$WEB/"
cp ../skills/luwes/SKILL.md "$WEB/skills/luwes/"
cp ../skills/luwes/scripts/engine.mjs "$WEB/skills/luwes/scripts/"
cp -R ../vendor/pdfjs "$WEB/vendor/"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>Luwes</string>
    <key>CFBundleIdentifier</key><string>com.local.luwes$([ "$MODE" = debug ] && echo .debug)</string>
    <key>CFBundleExecutable</key><string>Luwes</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleShortVersionString</key><string>$VERSION</string>
    <key>CFBundleVersion</key><string>$VERSION</string>
    <key>CFBundleIconFile</key><string>Luwes</string>
    <key>CFBundleDevelopmentRegion</key><string>en</string>
    <key>CFBundleLocalizations</key><array><string>en</string><string>id</string></array>
    <key>LSMinimumSystemVersion</key><string>14.0</string>
    <key>LSApplicationCategoryType</key><string>public.app-category.productivity</string>
    <key>NSHighResolutionCapable</key><true/>
</dict>
</plist>
PLIST

IDENTITY=$(security find-identity -v -p codesigning | awk '/Apple Development/{print $2; exit}')
codesign --force --options runtime --sign "${IDENTITY:--}" "$APP"
echo "Built $PWD/$APP"
