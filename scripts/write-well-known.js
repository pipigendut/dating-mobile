// Writes the files that let the web app's domain open the installed app
// (iOS Universal Links, Android App Links) into public/.well-known, which
// `expo export --platform web` copies to the site's root. Run by
// `npm run build:web`.
//
// From .env:
//   APPLE_TEAM_ID                      the Apple developer team id
//   ANDROID_CERT_SHA256                SHA-256 of the release signing certificate
//   ANDROID_DEV_CERT_SHA256            SHA-256 of the development build's certificate
// A platform whose values are not set gets no file: links then open the web
// app there.
require('dotenv/config');
const fs = require('fs');
const path = require('path');
const { APP_IDS, APP_LINK_PATHS } = require('../app-identity');

// npm runs scripts from the project root.
const out = path.resolve('public', '.well-known');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const teamId = process.env.APPLE_TEAM_ID;
if (teamId) {
  const aasa = {
    applinks: {
      details: [
        {
          appIDs: Object.values(APP_IDS.ios).map((id) => `${teamId}.${id}`),
          components: APP_LINK_PATHS.map((p) => ({ '/': p })),
        },
      ],
    },
  };
  fs.writeFileSync(path.join(out, 'apple-app-site-association'), JSON.stringify(aasa, null, 2) + '\n');
  console.log('Wrote apple-app-site-association');
} else {
  console.warn('APPLE_TEAM_ID is not set: links will not open the iOS app');
}

const certs = {
  production: process.env.ANDROID_CERT_SHA256,
  development: process.env.ANDROID_DEV_CERT_SHA256,
};
const statements = Object.entries(certs)
  .filter(([, sha]) => sha)
  .map(([env, sha]) => ({
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: APP_IDS.android[env], sha256_cert_fingerprints: [sha] },
  }));
if (statements.length) {
  fs.writeFileSync(path.join(out, 'assetlinks.json'), JSON.stringify(statements, null, 2) + '\n');
  console.log('Wrote assetlinks.json');
} else {
  console.warn('ANDROID_CERT_SHA256 is not set: links will not open the Android app');
}
