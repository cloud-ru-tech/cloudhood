#!/bin/bash
set -euo pipefail

version=$(node -p "require('./package.json').version")
image=${1:-"build/Cloudhood-$version-test.dmg"}
node scripts/check-extension-builds.mjs safari
hdiutil verify "$image"
mount=$(mktemp -d)
trap 'rmdir "$mount"' EXIT
hdiutil attach -nobrowse -readonly -mountpoint "$mount" "$image"
trap 'hdiutil detach "$mount" && rmdir "$mount"' EXIT

app="$mount/Cloudhood.app"
extension="$app/Contents/PlugIns/Cloudhood.appex"
test "$(readlink "$mount/Applications")" = /Applications
codesign --verify --deep --strict "$app"
for bundle in "$app" "$extension"; do
  xcrun lipo "$bundle/Contents/MacOS/Cloudhood" -verify_arch arm64 x86_64
  test "$(plutil -extract CFBundleShortVersionString raw "$bundle/Contents/Info.plist")" = "$version"
done
test "$(plutil -extract NSExtension.NSExtensionPointIdentifier raw "$extension/Contents/Info.plist")" = com.apple.Safari.web-extension
# Compare every packaged resource, including lazy chunks, fonts and icons.
# Keep the exclusions consistent with scripts/build-safari-app.mjs.
resources="$extension/Contents/Resources"
differences=$(rsync -rcni --delete --exclude='*.map' --exclude=.DS_Store --exclude=/src/ \
  build/safari/ "$resources/")
if [[ -n "$differences" ]]; then
  printf 'Embedded Safari resources differ from the build.\n%s\n' "$differences" >&2
  exit 1
fi
echo "Verified Cloudhood $version for Apple Silicon and Intel"
shasum -a 256 "$image"
