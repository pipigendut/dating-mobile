# Production image of the website: the landing page and the web app (PWA),
# the static output of `npm run build:web` served by nginx. Build from this directory's parent:
#
#   docker build -f .docker/Dockerfile -t swipee-web \
#     --build-arg EXPO_PUBLIC_API_URL=https://api.swipee.pipigendut.space \
#     --build-arg EXPO_PUBLIC_WEB_URL=https://swipee.pipigendut.space \
#     --build-arg EXPO_PUBLIC_BASIC_AUTH_USER=... --build-arg EXPO_PUBLIC_BASIC_AUTH_PASS=... \
#     .
#
# EXPO_PUBLIC_* values are written into the JS bundle when it is built, so
# each environment needs its own image; none of them is a secret. .env is
# not copied in (.dockerignore): the build arguments are the configuration.
#   Required:  EXPO_PUBLIC_API_URL, EXPO_PUBLIC_WEB_URL,
#              EXPO_PUBLIC_BASIC_AUTH_USER, EXPO_PUBLIC_BASIC_AUTH_PASS,
#              EXPO_PUBLIC_TURNSTILE_SITE_KEY (the backend's sign-in check)
#   Optional:  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (Google sign-in),
#              EXPO_PUBLIC_FIREBASE_* (web push), and for the .well-known
#              files that let links open the installed apps: APPLE_TEAM_ID,
#              ANDROID_CERT_SHA256, ANDROID_DEV_CERT_SHA256.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .

ARG APP_ENV=production
ARG EXPO_PUBLIC_API_URL
ARG EXPO_PUBLIC_WEB_URL
ARG EXPO_PUBLIC_BASIC_AUTH_USER
ARG EXPO_PUBLIC_BASIC_AUTH_PASS
ARG EXPO_PUBLIC_TURNSTILE_SITE_KEY
ARG EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=
ARG EXPO_PUBLIC_FIREBASE_API_KEY=
ARG EXPO_PUBLIC_FIREBASE_PROJECT_ID=
ARG EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
ARG EXPO_PUBLIC_FIREBASE_APP_ID=
ARG EXPO_PUBLIC_FIREBASE_VAPID_KEY=
ARG APPLE_TEAM_ID=
ARG ANDROID_CERT_SHA256=
ARG ANDROID_DEV_CERT_SHA256=

# Fail here rather than ship a bundle that stops at start.
RUN for v in EXPO_PUBLIC_API_URL EXPO_PUBLIC_WEB_URL EXPO_PUBLIC_BASIC_AUTH_USER EXPO_PUBLIC_BASIC_AUTH_PASS EXPO_PUBLIC_TURNSTILE_SITE_KEY; do \
      eval "test -n \"\$$v\"" || { echo "Build argument $v is required" >&2; exit 1; }; \
    done \
 && npm run build:web

FROM nginx:1.27-alpine AS runtime
COPY .docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1
