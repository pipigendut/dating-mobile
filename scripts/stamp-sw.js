// Finishes the service worker in a web export (dist/ by default, or the
// folder given as the first argument). Run by `npm run build:web` last, after
// `expo export --platform web` and scripts/write-landing.js.
//
// public/sw.js is copied into the export with a placeholder build id and an
// empty precache list. This sets
//   BUILD_ID  a hash of every exported file: it changes whenever anything in
//             the deployment does, which makes browsers install the new worker
//   PRECACHE  what the worker stores on install so the site opens offline:
//             the landing page (/) and its assets, the app shell (/app),
//             offline.html, the JS bundles and the fonts
// The bundle, font and landing asset names are content-hashed, so a
// precached copy never goes stale.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const out = path.resolve(process.argv[2] || 'dist');
const swPath = path.join(out, 'sw.js');

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

const files = listFiles(out)
  .map((file) => '/' + path.relative(out, file).split(path.sep).join('/'))
  .filter((url) => url !== '/sw.js')
  .sort();

const hash = crypto.createHash('sha256');
for (const url of files) {
  hash.update(url);
  hash.update(fs.readFileSync(path.join(out, url)));
}
const buildId = hash.digest('hex').slice(0, 16);

const precache = [
  '/',
  '/app',
  '/offline.html',
  ...files.filter(
    (url) =>
      url.startsWith('/_expo/static/') ||
      url.startsWith('/assets/landing/') ||
      (url.startsWith('/assets/') && url.endsWith('.ttf'))
  ),
];

function replaceLine(source, line, replacement) {
  if (!source.includes(line)) throw new Error(`${swPath}: "${line}" not found`);
  return source.replace(line, () => replacement);
}

let sw = fs.readFileSync(swPath, 'utf8');
sw = replaceLine(sw, "const BUILD_ID = 'dev';", `const BUILD_ID = '${buildId}';`);
sw = replaceLine(sw, 'const PRECACHE = [];', `const PRECACHE = ${JSON.stringify(precache, null, 2)};`);
fs.writeFileSync(swPath, sw);
console.log(`Stamped sw.js: build ${buildId}, ${precache.length} files to precache`);
