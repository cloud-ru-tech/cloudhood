#!/bin/bash
set -euo pipefail

frameworks="/Applications/Safari Technology Preview.app/Contents/Frameworks"
if [[ ! -d "$frameworks/WebKit.framework" ]]; then
  echo "Install Safari Technology Preview 257 or later in /Applications." >&2
  exit 1
fi

app="build/Cloudhood.app"
codesign --verify --deep --strict "$app"
for binary in "$app" "$app/Contents/PlugIns/Cloudhood.appex"; do
  xcrun lipo "$binary/Contents/MacOS/Cloudhood" -verify_arch arm64 x86_64
done
xcrun swiftc -target "$(uname -m)-apple-macosx15.4" safari/Smoke.swift -o build/cloudhood-smoke
DYLD_FRAMEWORK_PATH="$frameworks" DYLD_LIBRARY_PATH="$frameworks" build/cloudhood-smoke
