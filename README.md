# Dating Mobile RN

A modern, scalable dating application built with React Native and Expo, following the "Startup Scale Architecture Guide".

## 🚀 Architecture Overview

This project implements a **Feature-Based Architecture**, designed for scalability and maintainability.

### Key Principles:
- **Feature Encapsulation**: Each feature (Auth, Dashboard, Chat, etc.) contains its own screens, components, and logic.
- **Shared Infrastructure**: Unified UI components, hooks, and utilities.
- **State Management Separation**:
  - **UI State**: Managed via [Zustand](https://github.com/pmndrs/zustand).
  - **Server State**: Managed via [TanStack Query](https://tanstack.com/query/latest) (React Query).
- **Type Safety**: Strict TypeScript implementation with [Zod](https://github.com/colinhacks/zod) for schema validation.

## 📁 Project Structure

```text
src/
├── app/                # App setup: navigation, providers, hosts (announcements, links)
├── features/           # One folder per feature
│   ├── auth/ chat/ dashboard/ events/ face-verification/
│   ├── onboarding/ payments/ profile/
│   └── <feature>/
│       ├── screens/    # Screens: Name.tsx + Name.styles.ts
│       ├── components/ # Parts of the screens (a subfolder per screen when there are many)
│       ├── hooks/      # The screens' state and logic (useX.ts)
│       └── __tests__/
├── shared/             # Used by several features
│   ├── components/     # Shared components (ui/ for buttons and other atoms)
│   ├── hooks/ theme/ types/
│   └── utils/
├── services/           # API clients (services/api), uploads, push, store purchases
└── store/              # Zustand stores
```

### Code layout rules

Keep files small and each about one thing:

- **No file over about 300 lines.** A screen composes parts; it does not hold them all.
- **Styles in their own file**: `Name.styles.ts` next to `Name.tsx`, exporting `styles` from `StyleSheet.create`. A small component may keep a short `StyleSheet.create` at its bottom. Colours that follow the theme (`useTheme().colors`) stay inline in the component, since they change with light and dark.
- **Parts of a screen** go to `features/<feature>/components/` as typed components (data and callbacks as props), in a subfolder per screen when a screen has several (`components/settings/`, `components/likes/`...).
- **State and logic** that belong together (effects, state, handlers) go to a hook in `features/<feature>/hooks/useX.ts`; the screen calls it and renders.
- **Shared once used twice**: a style or component needed by two features goes to `shared/`; by two parts of one feature, to a shared file in that feature (e.g. `chat/components/chatShared.styles.ts`, `events/components/FilterChip.tsx`). Do not copy it.
- **No re-export files for old paths** after moving code: update the imports.

## 🛠 Tech Stack

- **Framework**: [Expo](https://expo.dev/) (React Native)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Navigation**: [React Navigation](https://reactnavigation.org/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) & [React Query](https://tanstack.com/query/latest)
- **Forms**: [React Hook Form](https://react-hook-form.com/) & [Zod](https://github.com/colinhacks/zod)
- **Icons**: [Lucide React Native](https://lucide.dev/guide/packages/lucide-react-native)
- **Styling**: [Linear Gradient](https://docs.expo.dev/versions/latest/sdk/linear-gradient/) & Native Styles
- **Authentication**: Google Sign-In

## 🏁 Getting Started

### Prerequisites
- Node.js (Late LTS)
- Expo Go app on your mobile device (for development)

### Installation
1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Running the App
Start the development server:
```bash
npm start
```
- Press `i` to open in iOS simulator
- Press `a` to open in Android emulator
- Scan the QR code with Expo Go to run on a physical device

### Running on the web
There are two ways, and only the second shows the landing page:

| | Command | What you get |
|---|---|---|
| Dev server | `npm run web` | The app only, at `/` (sign-in for a signed-out user). It reloads as you edit code. No landing page, no Help/Terms/Privacy pages. |
| Production build | `npm run build:web`, then `npx serve dist -l 8083` | The site as deployed: the landing page at `/`, the app at `/app`, and `/help`, `/terms`, `/privacy`. |

The landing page (`web/landing/`) is not part of the React Native app. `scripts/write-landing.js` assembles it during `npm run build:web`: it fills in the web address, the QR code and the fonts, puts the page at `/` and moves the app to `/app`. Opening `web/landing/index.html` directly shows unfilled `{{...}}` placeholders. To see a change to the landing page, build again.

When previewing a build:
- `npm run build:web` fetches the Help, Terms and Privacy pages from `EXPO_PUBLIC_API_URL`, so that API must be running.
- `npx serve` doesn't use the production `nginx.conf`, so a direct link such as `/event-invite/<token>` can return 404 there. In production, nginx sends any path without a file to the app.

The API the app calls comes from `.env`. To use a local backend without editing `.env`, put the override in `.env.local`, which is gitignored and takes precedence:
```bash
EXPO_PUBLIC_API_URL=http://localhost:8080
EXPO_PUBLIC_WEB_URL=http://localhost:8081
```
After changing an env file, restart with `npx expo start --web --clear`. Values set on the command line don't override `.env`.

### Checks
```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (eslint-config-expo); errors fail, warnings are old clean-up
npm test            # Jest (jest-expo); tests live in __tests__ folders next to the code
```

### Running on Physical Device (USB)
1. **Enable Developer Options & USB Debugging** on your device.
2. Connect your device to your computer via USB cable.
3. Verify connection:
   - Android: `adb devices`, `adb reverse tcp:8080 tcp:8080`, `adb reverse tcp:9090 tcp:9090`, `adb reverse --list`
   - iOS: `xcrun devicectl list devices` (or use Xcode)
4. Run the command:
   ```bash
   echo "sdk.dir=/Users/pipigendut/Library/Android/sdk" > android/local.properties

   # Android
   npx expo run:android

   # iOS
   npx expo run:ios
   ```

## Web (PWA) deploy

The site has a landing page at `/` and the web app at `/app`. The web app is
an installable PWA: `public/manifest.webmanifest` (`start_url` `/app`, `scope`
`/`, so app links like `/event-invite/x` open in the installed app's window),
the `public/index.html` template (iOS home-screen tags, `viewport-fit=cover`),
and a service worker, `public/sw.js`. The landing (`web/landing/`) is plain
HTML, CSS and JS, without the app's bundle; it links the same manifest, so
browsers offer to install from it too, and it uses the app's own font files.

`npm run build:web`, in order:

1. `scripts/write-well-known.js` and `scripts/write-pages.js` write the
   `.well-known` files and the static pages into `public/`.
2. `expo export --platform web` exports the app to `dist/`.
3. `scripts/write-landing.js` moves the app shell to `dist/app/index.html` and
   writes the landing as `dist/index.html`, with a QR code of
   `EXPO_PUBLIC_WEB_URL/app` drawn at build time as inline SVG, and its CSS
   and JS as content-hashed files in `dist/assets/landing/`.
4. `scripts/stamp-sw.js` gives `sw.js` a build id (a hash of the export) and
   the list of files to precache.

In development, `expo start --web` serves the app itself at `/` (and at every
path); the landing exists only in a web build.

| Path | Serves |
| --- | --- |
| `/` | The landing page |
| `/app`, and the app's link routes (`/event-invite/*`, `/invite/*`, `/events`, `/events/*`, `/redeem`, `/payments/*`) | The web app (`app/index.html`) |
| `/help`, `/terms`, `/privacy`, `/offline.html`, `/.well-known/*` | Static files |

**Caching and updates.** Bundles and assets (`/_expo/static/*`, `/assets/*`)
have content hashes in their names (the landing's CSS and JS too, in
`/assets/landing/`): the worker serves them cache-first and nginx lets
browsers keep them for a year. Pages are network-first and never kept by the
browser (`no-cache`); offline, `/` gets the cached landing, app routes the
cached app shell (`/app`), and the static pages `offline.html`. The worker is
registered by both the landing and the app. The API
(another origin) and `/.well-known/*` are never cached. Each build has its own
cache. A new deployment changes `sw.js`; browsers install it in the
background, and it waits: the app shows "A new version is available" and
Reload switches to it (`src/shared/components/AppServiceWorker.web.tsx`,
production builds only). The worker also shows web push notifications.

`/help`, `/terms` and `/privacy` are static pages (`scripts/write-pages.js`).

### Building the image

`.docker/Dockerfile` builds the export and serves it with nginx
(`.docker/nginx.conf`: `/` is the landing, app routes fall back to
`app/index.html`, cache headers,
`.well-known` files as JSON, gzip, `nosniff`, no framing). `EXPO_PUBLIC_*`
values are written into the bundle at build time, so they are build
arguments, and changing one means rebuilding. None is a secret.

| Build argument | |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Required. `https://api.swipee.pipigendut.space` |
| `EXPO_PUBLIC_WEB_URL` | Required. `https://swipee.pipigendut.space` |
| `EXPO_PUBLIC_BASIC_AUTH_USER`, `EXPO_PUBLIC_BASIC_AUTH_PASS` | Required. The API's basic-auth pair. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google sign-in. |
| `EXPO_PUBLIC_FIREBASE_API_KEY`, `_PROJECT_ID`, `_MESSAGING_SENDER_ID`, `_APP_ID`, `_VAPID_KEY` | Web push. Without them the web app offers none. |
| `APPLE_TEAM_ID`, `ANDROID_CERT_SHA256`, `ANDROID_DEV_CERT_SHA256` | The `.well-known` files that let links open the installed apps. |

### On the server

1. Point a DNS A record for `swipee.pipigendut.space` at the server.
2. In this directory, put the build arguments in `.env.production` (not
   committed), as `NAME=value` lines, and start the container. It listens on
   `127.0.0.1:3001`:

   ```bash
   docker compose --env-file .env.production -f .docker/docker-compose.yml up -d --build
   ```

3. Get a certificate, then install the host nginx server block
   (`.docker/nginx.front.conf.example`: HTTP to HTTPS, the ACME challenge,
   HSTS, proxy to the container):

   ```bash
   sudo certbot certonly --nginx -d swipee.pipigendut.space
   sudo cp .docker/nginx.front.conf.example /etc/nginx/sites-available/swipee-web
   sudo ln -s /etc/nginx/sites-available/swipee-web /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```

   To deploy a new version, run step 2's command again.

### After deploying

- `curl -sI https://swipee.pipigendut.space/.well-known/apple-app-site-association`
  is `200` with `Content-Type: application/json` and no redirect, and
  `/.well-known/assetlinks.json` likewise (if built with those arguments).
- `https://swipee.pipigendut.space/` shows the landing,
  `/app` and `/event-invite/x` load the app, and `/help`, `/terms` and
  `/privacy` load their pages.
- In dating-backend's production env: `WEB_APP_URL=https://swipee.pipigendut.space`,
  and the web app's origin in `ALLOWED_ORIGINS`. Then let the web app use the
  media buckets: `go run ./cmd/storage-cors -apply`.
- Chrome DevTools > Application: the manifest has no errors and the service
  worker is activated.

## 🛠 Debugging (Best Practices)

This project uses **Reactotron** for professional auditing of API requests and State management.

### Setup Reactotron Desktop:
1. Download [Reactotron Desktop](https://github.com/infinitered/reactotron/releases).
2. Open the app on your Mac.

### Connect Physical Device (Android):
1. Connect via USB.
2. Run port forwarding for Reactotron and Backend:
   ```bash
   adb reverse tcp:9090 tcp:9090  # Reactotron
   adb reverse tcp:8080 tcp:8080  # Backend
   ```
3. Run `npx expo run:android`.
4. Your device will appear in Reactotron under **"Dating App Mobile"**.

## ✨ Features Implemented
- [x] **Social Auth**: Google Sign-In integration.
- [x] **Onboarding**: Beautiful multi-step profile creation flow.
- [x] **Discovery**: Swipe-based discovery with advanced filtering.
- [x] **Premium Tiers**: Subscription models (Plus, Premium, Ultimate).
- [x] **Explorer Mode**: Search and match in different locations.
- [x] **Profile Management**: Profile verification, boosting, and account settings.

---
Built with ❤️ during the Startup Scale Refactoring.
