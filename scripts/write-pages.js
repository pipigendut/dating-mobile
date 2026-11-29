// Builds the website pages admins write in the dashboard (App configs) into
// static pages, the way a static site generator does: their HTML is fetched
// from the API at build time and written to public/<path>/index.html, which
// `expo export --platform web` copies to the site. A change in the dashboard
// shows after the next web deploy. Run by `npm run build:web`; the build
// stops if the API cannot be reached.
//
// From .env: EXPO_PUBLIC_API_URL, EXPO_PUBLIC_BASIC_AUTH_USER/PASS.
require('dotenv/config');
const fs = require('fs');
const path = require('path');
const { Buffer } = require('buffer');

const PAGES = [
  { key: 'help_page', path: 'help', title: 'Help & Support', description: 'Get help with Swipee.' },
  { key: 'terms_page', path: 'terms', title: 'Terms of Service', description: 'The rules for using Swipee, its subscriptions and purchases.' },
  { key: 'privacy_page', path: 'privacy', title: 'Privacy Policy', description: 'How Swipee collects, uses and protects your personal data.' },
];

const api = process.env.EXPO_PUBLIC_API_URL;
const user = process.env.EXPO_PUBLIC_BASIC_AUTH_USER;
const pass = process.env.EXPO_PUBLIC_BASIC_AUTH_PASS;
if (!api || !user || !pass) {
  console.error('write-pages: EXPO_PUBLIC_API_URL and EXPO_PUBLIC_BASIC_AUTH_USER/PASS are required');
  process.exit(1);
}

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The same frame as public/terms and public/privacy.
const page = ({ title, description }, html) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(title)} · Swipee</title>
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="#0F1013" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#F6F5F3" media="(prefers-color-scheme: light)">
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/legal.css">
</head>
<body>
<div class="page">
<header>
  <span class="logo" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M12 21.35 10.55 20.03C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35Z"/></svg></span>
  <a class="brand" href="/">swipee</a>
</header>

<main>
${html}
</main>

<footer>
  <a href="/terms">Terms of Service</a> · <a href="/privacy">Privacy Policy</a> · <a href="/app">Open Swipee</a>
</footer>
</div>
</body>
</html>
`;

async function main() {
  const auth = 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
  for (const p of PAGES) {
    const res = await fetch(`${api.replace(/\/+$/, '')}/api/v1/pages/${p.key}`, {
      headers: { Authorization: auth, 'X-Client-Platform': 'web' },
    });
    if (!res.ok) throw new Error(`${p.key}: HTTP ${res.status}`);
    // The API keeps only safe HTML (it is sanitized when an admin saves it).
    const { data } = await res.json();
    const dir = path.resolve('public', p.path);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), page(p, data.html));
    console.log(`Wrote /${p.path}`);
  }
}

main().catch((err) => {
  console.error('write-pages:', err.message);
  process.exit(1);
});
