# Release Setup

[English](RELEASE_SETUP.md) | [Русский](RELEASE_SETUP.ru.md)

The `Release` GitHub Actions workflow publishes one shared application version to Chrome Web Store and Firefox Add-ons.

## Version Rules

The workflow calculates the next version from commits after the latest `v<major>.<minor>.<patch>` tag:

- `major`: a conventional commit with `!`, such as `feat!:`, or a commit body with `BREAKING CHANGE:`
- `minor`: a conventional `feat:` commit
- `patch`: any other set of changes

The calculated version is written to:

- `package.json`
- `manifest.chromium.json`
- `manifest.firefox.json`
- `manifest.safari.json`

After validating the browser ZIPs, the workflow pushes the version commit and tag atomically. Immediately before publishing GitHub Release, it checks that the remote tag still points to this exact commit. If the tag has moved or disappeared, publication stops. The Chrome and Firefox store uploads and macOS packaging start independently after the ZIPs are published.

If GitHub Release publication fails after the tag was pushed, choose **Re-run failed jobs** in the original run. The `github-release` job reuses the built archives and verifies the remote tag again. A repeated `release-tag` job also checks the existing tag against the expected parent commit and file tree.

### Retry the macOS image

If only the DMG failed, run **Actions → Release Safari DMG → Run workflow** on `main` and enter an existing release tag such as `v1.13.0`. The workflow checks that the tagged commit belongs to `main`, downloads the published Safari ZIP, verifies its SHA-256 digest and packages it using the tagged source. A separate upload job checks the tag, release ID and ZIP digest again before attaching `Cloudhood-v<version>.dmg`. If the DMG is already published, the workflow skips the macOS build and upload. Neither store build is republished. If GitHub left an empty `starter` asset after a failed upload, the workflow rechecks its ID, name, state and size before removing the placeholder and retrying.

PR artifacts expire after 14 days. Release archives and DMGs use the same repository retention policy. Configure retention for at least 30 days to cover GitHub’s retry window. The manual DMG workflow uses the GitHub Release ZIP and can run after Actions artifacts expire.

Safari DMGs use ad hoc signing for tests and require no Apple secrets. See [Developer ID distribution](safari/README.md#team-distribution-outside-the-mac-app-store) for team builds.

## Required Secrets

Configure these repository Actions secrets:

- `PAT`: SSH private key used to push the version commit and tag
- `CHROME_EXTENSION_ID`
- `CHROME_CLIENT_ID`
- `CHROME_CLIENT_SECRET`
- `CHROME_REFRESH_TOKEN`
- `CHROME_PUBLISH_TARGET`
- `FIREFOX_EXTENSION_ID`
- `FIREFOX_JWT_ISSUER`
- `FIREFOX_JWT_SECRET`

## Publish

Open **Actions**, select **Release**, and run the workflow from `main`. Only one release workflow runs at a time.
