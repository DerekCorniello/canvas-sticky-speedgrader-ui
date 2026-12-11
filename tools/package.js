const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const manifest = require(path.join(root, 'manifest.json'));
const project = require(path.join(root, 'package.json'));

if (manifest.version !== project.version) {
  throw new Error('The manifest and package versions must match before packaging.');
}

const files = [
  'manifest.json',
  'content.js',
  'content.css',
  'LICENSE',
  'icons/icon-16.png',
  'icons/icon-48.png',
  'icons/icon-128.png',
];

for (const file of files) {
  if (!fs.existsSync(path.join(root, file))) {
    throw new Error(`Missing extension file: ${file}`);
  }
}

const outputDir = path.join(root, 'dist');
const output = path.join(outputDir, `${project.name}-${manifest.version}.zip`);
fs.mkdirSync(outputDir, { recursive: true });
fs.rmSync(output, { force: true });

const result = spawnSync('zip', ['-q', '-X', '-D', output, ...files], {
  cwd: root,
  stdio: 'inherit',
});

if (result.error) {
  throw new Error(`Could not run zip: ${result.error.message}`);
}
if (result.status !== 0) {
  throw new Error(`zip failed with exit code ${result.status}`);
}

console.log(`Created ${path.relative(root, output)}`);
