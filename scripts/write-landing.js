// Puts the landing page at the site's root and the web app at /app, in a web
// export (dist/ by default, or the folder given as the first argument). Run
// by `npm run build:web` after `expo export --platform web` and before
// scripts/stamp-sw.js, so the service worker's build id covers the landing.
//
//   dist/index.html      the export's app shell, moved to dist/app/index.html
//   dist/robots.txt, dist/sitemap.xml   what search engines may list
//   web/landing/         the landing's source, written as dist/index.html and
//                        dist/assets/landing/landing.<hash>.css|js
//
// The landing's {{...}} values:
//   WEB_URL      EXPO_PUBLIC_WEB_URL (from .env or the environment)
//   QR_SVG       a QR code of this page (<WEB_URL>/), drawn here as inline SVG:
//                on a phone it opens the landing, where Swipee is installed
//   FONT_<w>     the app's Plus Jakarta Sans files in the export
//   LANDING_CSS, LANDING_JS   the content-hashed asset urls
require('dotenv/config');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const out = path.resolve(process.argv[2] || 'dist');
// npm runs scripts from the project root.
const src = path.resolve('web', 'landing');

const webUrl = (process.env.EXPO_PUBLIC_WEB_URL || '').replace(/\/+$/, '');
if (!webUrl) {
  console.error('write-landing: EXPO_PUBLIC_WEB_URL is required');
  process.exit(1);
}

const FONT_WEIGHTS = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold' };

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

const toUrl = (file) => '/' + path.relative(out, file).split(path.sep).join('/');

function fill(source, values, name) {
  return source.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`${name}: no value for {{${key}}}`);
    return values[key];
  });
}

// Writes the file under a name with its content hash, like the export's assets.
function writeHashed(name, content) {
  const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
  const [base, ext] = name.split('.');
  const file = path.join(out, 'assets', 'landing', `${base}.${hash}.${ext}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return toUrl(file);
}

async function main() {
  const shell = path.join(out, 'index.html');
  const appShell = path.join(out, 'app', 'index.html');
  if (!fs.existsSync(shell) || fs.existsSync(appShell)) {
    throw new Error(`${out} is not a fresh web export: run \`expo export --platform web\` first`);
  }
  fs.mkdirSync(path.dirname(appShell), { recursive: true });
  fs.renameSync(shell, appShell);

  const exported = listFiles(path.join(out, 'assets'));
  const fonts = {};
  for (const [weight, name] of Object.entries(FONT_WEIGHTS)) {
    const pattern = new RegExp(`^PlusJakartaSans_${weight}${name}\\.[0-9a-f]+\\.ttf$`);
    const file = exported.find((f) => pattern.test(path.basename(f)));
    if (!file) throw new Error(`PlusJakartaSans_${weight}${name} is not in the export`);
    fonts[`FONT_${weight}`] = toUrl(file);
  }

  const landingUrl = `${webUrl}/`;
  const qr = (await QRCode.toString(landingUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#141519', light: '#FFFFFF' } }))
    .trim()
    .replace('<svg ', `<svg role="img" aria-label="QR code for ${webUrl.replace(/^https?:\/\//, '')}" `);

  const css = fill(fs.readFileSync(path.join(src, 'landing.css'), 'utf8'), fonts, 'landing.css');
  const js = fs.readFileSync(path.join(src, 'landing.js'), 'utf8');
  const html = fill(fs.readFileSync(path.join(src, 'index.html'), 'utf8'), {
    ...fonts,
    WEB_URL: webUrl,
    QR_SVG: qr,
    LANDING_CSS: writeHashed('landing.css', css),
    LANDING_JS: writeHashed('landing.js', js),
  }, 'index.html');
  fs.writeFileSync(shell, html);
  console.log(`Wrote the landing page (QR code: ${landingUrl}); the web app is at /app`);

  writeSearchFiles();
}

// The pages search engines may list: the landing and the static pages
// (scripts/write-pages.js). The app and personal links (invites, payments,
// redeem codes) stay out.
const PUBLIC_PAGES = ['/', '/help', '/terms', '/privacy'];
const PRIVATE_PATHS = ['/app', '/event-invite/', '/invite/', '/events', '/payments/', '/redeem', '/subscription'];

function writeSearchFiles() {
  const robots = ['User-agent: *', 'Allow: /', ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`), '', `Sitemap: ${webUrl}/sitemap.xml`, ''];
  fs.writeFileSync(path.join(out, 'robots.txt'), robots.join('\n'));
  const urls = PUBLIC_PAGES.map((p) => `  <url><loc>${webUrl}${p}</loc></url>`);
  fs.writeFileSync(
    path.join(out, 'sitemap.xml'),
    ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, '</urlset>', ''].join('\n'),
  );
  console.log('Wrote robots.txt and sitemap.xml');
}

main().catch((err) => {
  console.error('write-landing:', err.message);
  process.exit(1);
});
