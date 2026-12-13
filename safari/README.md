# Cloudhood for macOS

[Русская инструкция](README.ru.md)

The SwiftUI app contains a Safari Web Extension. The app and extension target macOS 14 and later on Apple Silicon and Intel. Custom headers require a compatible WebKit build such as [Safari Technology Preview 257](https://webkit.org/blog/18652/release-notes-for-safari-technology-preview-257/) or newer. The browser may require a newer macOS version.

For filtered cookies, specify a concrete host, such as `*://example.com/*`. Cloudhood backs up host-only session cookies in browser session storage. Pausing or switching profiles restores a cookie only while it still matches the value and attributes Cloudhood applied. Persistent cookies and cookies with a broader scope are left untouched. With no filters, cookie rules can apply to all allowed sites.

## Local checks

Run these commands from the repository root with Xcode and pnpm installed.

```sh
pnpm install --frozen-lockfile
pnpm build:safari-app
pnpm check:safari-dmg
pnpm test:safari-app
```

The default image is `build/Cloudhood-<version>-test.dmg`. It uses ad hoc signing. See [Apple's instructions for unsigned extensions](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension). An organization's Mac policies may prevent installation.

The smoke test needs macOS 15.4 or newer and Safari Technology Preview in Applications. It loads the packaged extension in an isolated WebKit window, checks the popup and settings, exercises profiles, rules, cookies, JSON and log generation, then exits. It grants permissions inside the test context. To verify Safari's own permission handling, use an HTTP server you control and a nonsecret header. Check the received header on a document, script, fetch and XHR, then repeat with Cloudhood paused and with an unmatched URL.

Use `pnpm test:safari-network` for the HTTP check. Open the printed address in the browser, follow the test profile instructions, and stop the server with Ctrl+C.

## Builds and updates

The local build was verified using Node.js 24, pnpm 10.10.0 and Xcode 26.6. [PR](../.github/workflows/pr.yml) and [Release](../.github/workflows/release.yml) call [Safari DMG](../.github/workflows/safari-dmg.yml) to package the validated Safari ZIP and check the mounted image on macOS. Run the Technology Preview tests locally.

Download PR builds from Actions within 14 days. The publisher posts tester links only for an open PR from this repository when the original base and head commits still match and both the PR author and the workflow actor have write access. It skips publication for contributors without write access, including Dependabot. The artifact metadata records the actual merge commit in `buildSha`.

The macOS job attaches `Cloudhood-v<version>.dmg` to the release after publishing the browser ZIPs. If macOS packaging fails, follow the [DMG retry instructions](../RELEASE_SETUP.md#retry-the-macos-image). PR and release DMGs use ad hoc signing, even when the file name omits `-test`.

Updates are manual. Export profiles first. Quit the app and browser, replace the app in Applications, launch it and verify access in Safari. Keep the bundle IDs and signing team stable. Before switching from a temporary copy, export profiles and disable that copy, then import the JSON into the new extension. Release sets the same version for all platforms. PR artifacts use the short commit SHA.

## Team distribution outside the Mac App Store

Use the organization's approved bundle identifier and a Developer ID Application certificate with its private key in the signing Mac's keychain. Keep the bundle identifier stable across upgrades. The extension adds `.Extension` to it.

```sh
security find-identity -v -p codesigning
SAFARI_BUNDLE_ID='ru.cloud.cloudhood' \
SAFARI_SIGN_IDENTITY='Developer ID Application: Example Company (TEAMID)' \
  pnpm build:safari-app
pnpm test:safari-app
```

The build signs the extension, host and disk image. The following step uploads the signed DMG to Apple. Use an authorized signing machine with an existing notarytool keychain profile. Review the submission result and proceed only after Apple returns `Accepted`.

```sh
version=$(node -p "require('./package.json').version")
dmg="build/Cloudhood-$version.dmg"
xcrun notarytool submit "$dmg" --keychain-profile "cloudhood-notary" --wait
```

Attach the ticket and verify the image before handing it to colleagues.

```sh
xcrun stapler staple "$dmg"
xcrun stapler validate "$dmg"
spctl --assess --type open --context context:primary-signature --verbose "$dmg"
```

Test a downloaded copy on a separate Mac, including a browser restart. Follow [Apple's Safari distribution guide](https://developer.apple.com/documentation/safariservices/distributing-your-safari-web-extension).
