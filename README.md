![Cloudhood](https://github.com/cloud-ru-tech/cloudhood/assets/24465747/0a026d8b-be14-4f1f-9be3-d4e6056aea20)

<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Rating" src="https://img.shields.io/chrome-web-store/rating/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Rating"></a>
<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Users" src="https://img.shields.io/chrome-web-store/users/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Users&color=%2325c2a0"></a>
<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Version" src="https://img.shields.io/chrome-web-store/v/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Version"></a>
<a href="https://github.com/cloud-ru-tech/cloudhood/releases"><img alt="GitHub Release Date" src="https://img.shields.io/github/release-date/cloud-ru-tech/cloudhood?label=Release%20Date" /></a>

## 🌐 Language / Язык

- **[English](README.md)** (International version)
- **[Русский](README.ru.md)** (Russian version)

---

## About Cloudhood

Cloudhood is a powerful browser extension that allows users to control HTTP request headers that will be embedded in all web requests. Built with modern web technologies and following Feature-Sliced Design architecture principles.

### Key Features

- **Header Management**: Create, edit, and manage custom HTTP headers
- **Profile System**: Organize headers into reusable profiles
- **Cross-Browser Support**: Works on Chrome, Firefox and Safari on macOS
- **Import/Export**: Share profiles between devices and team members
- **Real-time Application**: Headers are applied instantly to web requests
- **Modern UI**: Clean, intuitive interface built with React and TypeScript

### How It Works

Cloudhood saves profiles in local extension storage. The browser applies the active profile to outgoing requests using the `declarativeNetRequest` API.

## 📚 Documentation

- **[Project Map](PROJECT_MAP.md)** - Detailed architecture and project structure overview
- **[Architecture Diagrams](ARCHITECTURE_DIAGRAMS.md)** - Visual schemas of architecture and data flows
- **[Developer Guide](DEVELOPER_GUIDE.md)** - Complete developer handbook

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 10.10.0
- Chrome, Firefox or Safari on macOS

### Installation

```bash
# Clone the repository
git clone https://github.com/cloud-ru-tech/cloudhood.git
cd cloudhood

# Install dependencies
pnpm install

# Start development server for Chrome
pnpm dev:chrome

# Start development server for Firefox
pnpm dev:firefox
```

### Loading the Extension

#### Chrome
1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked extension"
4. Select the `build/chrome` directory

#### Firefox
1. Build the extension and start the development watcher:
   ```bash
   pnpm build:firefox
   pnpm dev:firefox
   ```
2. Open `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Select `build/firefox/manifest.json`

The watcher rebuilds the popup when its source files change. Automatic reload is not currently supported for Firefox, so click "Reload" for Cloudhood on the `about:debugging` page after a rebuild. If `src/background.ts` changes, stop the watcher, run `pnpm build:firefox`, and start `pnpm dev:firefox` again.

#### Safari on macOS

**Mac app** — Open the DMG, drag Cloudhood into Applications and launch it. Enable Cloudhood in Safari Technology Preview → Settings → Extensions. Grant access to the relevant sites and API domains. Export your profiles before disabling any temporary installation and import them in the app extension. Only enable one copy at a time.

Build the universal app and disk image with `pnpm build:safari-app` on macOS with Xcode. Run `pnpm test:safari-app` with Safari Technology Preview installed in Applications on macOS 15.4 or newer. Local `-test.dmg` builds and the DMGs from PRs and GitHub Releases use ad hoc signing. macOS can block them on another Mac, and Safari requires Developer → Allow unsigned extensions on each browser launch. See [signing and distribution](safari/README.md) for team builds.

For custom headers such as `cp-front-header`, use [Safari Technology Preview](https://developer.apple.com/safari/download/) [257 or later](https://webkit.org/blog/18652/release-notes-for-safari-technology-preview-257/). Safari 27.2 rejects these names. Cloudhood lists rejected headers in the popup and applies the remaining supported rules.

**Temporary installation without the Mac app**

1. Run `pnpm build:safari` and `pnpm check:safari-build`, or download the Safari ZIP from GitHub Releases.
2. In Safari Settings → Advanced, enable features for web developers. Under Developer, choose **Add Temporary Extension…** and select `build/safari` or the ZIP.
3. Enable Cloudhood and grant access to the sites you use, including any separate API domains.
4. Set a URL filter before adding a test header. Inspect the request in Network, then pause Cloudhood and repeat. Without active filters, headers apply to all permitted sites.

Safari removes [temporary extensions](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) after 24 hours or when you quit. Export your profile before quitting. To [package a signed app](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari), run `xcrun safari-web-extension-packager build/safari --macos-only --project-location build/safari-xcode` and configure signing in the generated Xcode project.

## 🧪 Testing

### Unit Tests

```bash
# Run unit tests
pnpm test:unit

# Run with coverage
pnpm test:unit --coverage
```

### E2E Tests

```bash
# Install browsers (first time only)
pnpm exec playwright install

# Run E2E tests
pnpm test:e2e

# Run in CI mode
pnpm test:e2e:ci
```

For E2E tests, always import the test fixtures:

```typescript
import { expect, test } from './fixtures';
```

When new UI functionality is added, it must be covered by screenshot E2E tests. Add new scenarios under `tests/e2e/screenshot-tests/specs/` and update snapshots with:

```bash
pnpm test:e2e:screenshots:update
```

## 🛠️ Development

### Development Commands

```bash
# Chrome development with hot reload
pnpm dev:chrome

# Firefox development watcher
pnpm dev:firefox

# Build for Chrome
pnpm build:chromium

# Build for Firefox
pnpm build:firefox

# Build for all browsers
pnpm build

# Lint code
pnpm lint
```

### Local Build

For local Firefox builds, set the `FIREFOX_EXTENSION_ID` environment variable:

```bash
FIREFOX_EXTENSION_ID=your-extension-id@example.com pnpm run build:firefox
```

**Note**: This variable is not needed for GitHub Actions builds as it's automatically set from secrets.

### Architecture

The project follows **Feature-Sliced Design** architecture:

```
src/
├── app/          # Application initialization
├── pages/        # Pages (widget composition)
├── widgets/      # High-level UI blocks
├── features/     # User-facing features
├── entities/     # Business entities
└── shared/       # Shared resources
```

### Technology Stack

- **Frontend**: React 18 + TypeScript
- **State Management**: Effector
- **UI Library**: @cloud-ru/ds-* (Cloud.ru design system)
- **Build Tool**: Vite
- **Testing**: Vitest + Playwright
- **Architecture**: Feature-Sliced Design

## 📦 Building Extensions

### Chrome Extension

```bash
pnpm build:chromium
```

The extension will be built in the `build/chrome` directory.

### Firefox Extension

```bash
pnpm build:firefox
```

The extension will be built in the `build/firefox` directory.

### Firefox Sources Archive

```bash
npm run build:firefox-sources
```

Creates a ZIP archive with source code required for Firefox Add-ons submission. Mozilla requires source code submission for extensions that use build tools or minification.

## 🚀 Releasing

Run the `Release` workflow from the `main` branch to publish a synchronized release. The workflow:

1. Determines the next shared version from commits since the latest `v*` tag
2. Applies the same version to `package.json` and all three browser manifests
3. Builds extensions for Chrome, Firefox and Safari
4. Creates ZIP archives for all three browsers
5. Creates source code archive for Firefox Add-ons submission
6. Creates a GitHub Release with the ZIP archives and a commit list
7. Publishes to Chrome Web Store and Firefox Add-ons (with source code)
8. In parallel with the store uploads, packages the published Safari ZIP as a macOS app and attaches the verified DMG to the release. A DMG failure does not block the stores

See [Release setup](RELEASE_SETUP.md) for details on configuring the release automation.

## 🤝 Contributing

### Development Process

1. Create a feature branch from `main`
2. Make changes following FSD architecture
3. Add tests for new functionality
4. Run `pnpm lint` and fix any issues
5. Run `pnpm test:unit && pnpm test:e2e`
6. Create a Pull Request

### Code Standards

- Use TypeScript strictly
- Follow Feature-Sliced Design architecture
- Add comments for complex logic
- Use Effector for state management
- Write tests for new functionality

### Commits

Use conventional commits:

```
feat: add profile export functionality
fix: resolve header saving issue
docs: update documentation
test: add tests for utilities
```

## 🔗 Links

- **Chrome Web Store**: [Install Cloudhood](https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp)
- **Firefox Add-ons**: [Install Cloudhood](https://addons.mozilla.org/en-US/firefox/addon/cloudhood/)
- **GitHub Releases**: [Latest Releases](https://github.com/cloud-ru-tech/cloudhood/releases)
- **Privacy Policy**: [Cloudhood Privacy Policy](PRIVACY_POLICY.md)

## 📄 License

[Apache License 2.0](LICENSE)

---

## 🏢 About Cloud.ru

Cloudhood is developed by [Cloud.ru](https://cloud.ru/) - a leading Russian cloud provider offering comprehensive cloud solutions and services.

**Made with ❤️ by the Cloud.ru team**
