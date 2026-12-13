import { execFileSync } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

// Files and folders to exclude from sources
const EXCLUDE_PATTERNS = [
  'node_modules',
  'dist',
  'build',
  'firefox-sources',
  '.git',
  '.github',
  'coverage',
  'reports',
  '*.log',
  '.DS_Store',
  'Thumbs.db',
  '.vscode',
  '.idea',
  '*.zip',
  '*.tar.gz',
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  'tests',
];

// Files required to reproduce the extension build
const REQUIRED_FILES = [
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig.json',
  'vite.config.ts',
  'vite.background.config.ts',
  'manifest.chromium.json',
  'manifest.firefox.json',
  'manifest.safari.json',
];

// Specific files to include at the project root
const INCLUDE_FILES = [
  ...REQUIRED_FILES,
  'README.md',
  'LICENSE',
  'CODEOWNERS',
  'RELEASE_SETUP.md',
  'RELEASE_SETUP.ru.md',
  'lint-staged.config.mjs',
  'stylelint.config.cjs',
  'vitest.config.ts',
  'BUILD_INSTRUCTIONS.md',
];

// Directories to include
const INCLUDE_DIRECTORIES = ['src', 'scripts'];

function shouldExclude(filePath, relativePath) {
  return EXCLUDE_PATTERNS.some(pattern => {
    if (pattern.includes('*')) {
      return relativePath.includes(pattern.replace(/\*/g, ''));
    }
    return relativePath.includes(pattern);
  });
}

async function createBuildInstructions() {
  console.log('📝 Creating build instructions...');

  const instructions = `# CloudHood Firefox Build Instructions

## System Requirements

- Node.js 24
- pnpm 10.10.0

## Install Dependencies

\`\`\`bash
pnpm install --frozen-lockfile
\`\`\`

## Build the Extension

To build the Firefox extension, run:

\`\`\`bash
pnpm build:firefox
\`\`\`

The built extension will be located in \`build/firefox/\`.

## Additional Commands

- \`pnpm lint\` - lint the codebase
- \`pnpm test:unit\` - run unit tests
- \`pnpm dev:firefox\` - start Firefox development mode
- \`pnpm build:chromium\` - build for Chromium/Chrome

## Project Structure

- \`src/\` - extension source code
- \`scripts/\` - build scripts
- \`manifest.firefox.json\` - Firefox manifest
- \`manifest.chromium.json\` - Chromium manifest
- \`vite.config.ts\` - Vite configuration
- \`vite.background.config.ts\` - background worker build configuration
- \`tsconfig.json\` - TypeScript configuration
- \`pnpm-lock.yaml\` - locked dependencies
- \`patches/\` - dependency patches

## Configuration Files

- \`lint-staged.config.mjs\` - pre-commit hooks configuration
- \`stylelint.config.cjs\` - StyleLint configuration
- \`vitest.config.ts\` - test configuration

## Notes

This archive contains the full CloudHood extension source code.
Dependencies are locked in pnpm-lock.yaml and installed by running \`pnpm install --frozen-lockfile\`.

The extension supports both Firefox and Chromium browsers.
Separate manifests are used for each browser type.
`;

  await fs.writeFile(path.join(PROJECT_ROOT, 'BUILD_INSTRUCTIONS.md'), instructions);
  console.log('✓ BUILD_INSTRUCTIONS.md');
}

async function createSourcesArchive(requiredFiles) {
  console.log('📦 Creating source archive...');

  const archiveName = `cloudhood-firefox-sources.zip`;
  const archivePath = path.join(PROJECT_ROOT, archiveName);

  try {
    // Remove the old archive if it exists
    if (await fs.pathExists(archivePath)) {
      await fs.remove(archivePath);
    }

    // Build the list of files to archive
    const filesToArchive = new Set(requiredFiles);

    // Add primary files
    for (const file of INCLUDE_FILES) {
      const filePath = path.join(PROJECT_ROOT, file);
      if (await fs.pathExists(filePath)) {
        filesToArchive.add(file);
      }
    }

    // Add directories
    for (const dir of INCLUDE_DIRECTORIES) {
      const dirPath = path.join(PROJECT_ROOT, dir);
      if (await fs.pathExists(dirPath)) {
        filesToArchive.add(dir);
      }
    }

    // Add configuration files
    const rootFiles = await fs.readdir(PROJECT_ROOT);
    for (const file of rootFiles) {
      const filePath = path.join(PROJECT_ROOT, file);
      const stats = await fs.stat(filePath);

      if (stats.isFile() && !INCLUDE_FILES.includes(file)) {
        if (
          file.includes('.config.') ||
          file.startsWith('.') ||
          file.endsWith('.json') ||
          file.endsWith('.js') ||
          file.endsWith('.ts') ||
          file.endsWith('.md')
        ) {
          if (!shouldExclude(filePath, file)) {
            filesToArchive.add(file);
          }
        }
      }
    }

    // Create the zip archive
    execFileSync('zip', ['-r', archiveName, ...filesToArchive], {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
    });

    // Reject incomplete source archives before releasing or uploading them.
    const archiveEntries = new Set(
      execFileSync('unzip', ['-Z1', archivePath], { encoding: 'utf8' }).trim().split(/\r?\n/),
    );
    for (const file of [...requiredFiles, 'BUILD_INSTRUCTIONS.md']) {
      if (!archiveEntries.has(file)) {
        throw new Error(`Missing required archive entry: ${file}`);
      }
    }

    console.log(`✓ Archive created: ${archiveName}`);
    console.log(`📍 Path: ${archivePath}`);

    // Show archive size
    const stats = await fs.stat(archivePath);
    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`📊 Archive size: ${sizeMB} MB`);
  } catch (error) {
    console.error('❌ Error creating archive:', error.message);
    process.exit(1);
  }
}

async function validateSources() {
  console.log('🔍 Checking project files...');

  const packageJson = await fs.readJson(path.join(PROJECT_ROOT, 'package.json'));
  const requiredFiles = [...REQUIRED_FILES, ...Object.values(packageJson.pnpm?.patchedDependencies ?? {})];

  for (const file of [...requiredFiles, ...INCLUDE_DIRECTORIES]) {
    const filePath = path.join(PROJECT_ROOT, file);
    if (!(await fs.pathExists(filePath))) {
      console.error(`❌ Missing required file: ${file}`);
      process.exit(1);
    }
  }

  console.log('✓ All required files are present');
  return requiredFiles;
}

async function main() {
  try {
    console.log('🚀 Starting source archive build for Firefox Store...\n');

    const requiredFiles = await validateSources();
    console.log('');

    await createBuildInstructions();
    console.log('');

    await createSourcesArchive(requiredFiles);
    console.log('');

    // Remove BUILD_INSTRUCTIONS.md after creating the archive
    await fs.remove(path.join(PROJECT_ROOT, 'BUILD_INSTRUCTIONS.md'));

    console.log('✅ Source archive build completed successfully!');
    console.log('🔍 The archive is ready for submission to Firefox Store');
  } catch (error) {
    console.error('❌ Error building sources:', error);
    process.exit(1);
  }
}

main();
