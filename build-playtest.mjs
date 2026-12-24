import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [source] = process.argv.slice(2);
if (!source) throw new Error('Usage: node build-playtest.mjs <TallySpace source folder>');

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'docs');
const templates = path.join(root, 'playtest-files');
const input = path.join(root, 'stage');
const staticFiles = ['offline.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
await mkdir(output, { recursive: true });
execFileSync(process.execPath, ['--experimental-vm-modules', path.join(root, 'bundle-game.mjs'), source, input], { stdio: 'inherit' });

const bundled = await readFile(path.join(input, 'Play TallySpace.html'), 'utf8');
const header = `<link rel="manifest" href="./manifest.webmanifest">
    <link rel="apple-touch-icon" href="./icon-192.png">
    <style>
      #playtest-status { margin: 0; padding: 0.4rem 0.75rem; text-align: center; color: #b8d8f2; background: #091426; font-size: 0.8rem; }
    </style>
  </head>`;
const page = bundled
  .replace(' — Offline</title>', ' — Playtest</title>')
  .replace("script-src 'unsafe-inline' data:", "script-src 'self' 'unsafe-inline' data:")
  .replace("img-src data:", "img-src 'self' data:; manifest-src 'self'; worker-src 'self'")
  .replace('</head>', () => header)
  .replace('<body>', '<body>\n    <p id="playtest-status" role="status">Preparing offline play…</p>')
  .replace('</body>', '  <script type="module" src="./offline.js"></script>\n  </body>');

const worker = await readFile(path.join(templates, 'service-worker.js'), 'utf8');
const fingerprint = createHash('sha256').update(page).update(worker);
for (const file of staticFiles) {
  fingerprint.update(await readFile(path.join(templates, file)));
  await copyFile(path.join(templates, file), path.join(output, file));
}
await writeFile(path.join(output, 'index.html'), page);
await writeFile(path.join(output, '.nojekyll'), '');
await writeFile(path.join(output, 'service-worker.js'), worker.replace('BUILD_ID', fingerprint.digest('hex').slice(0, 16)));
