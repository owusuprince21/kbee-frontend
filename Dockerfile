# syntax=docker/dockerfile:1

# ---------- base (pnpm via corepack, version pinned by package.json "packageManager") ----------
FROM node:24-alpine AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN apk add --no-cache libc6-compat && corepack enable
WORKDIR /app


# ---------- deps ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile


# ---------- builder ----------
FROM base AS builder

# NEXT_PUBLIC_* values are inlined into the JS bundle at BUILD time,
# so they must be passed as build args (Dokploy: "Build-time Arguments").
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_MEDIA_URL
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID
ARG NEXT_PUBLIC_FIREBASE_AUTH_PERSISTENCE=local
ARG NEXT_PUBLIC_GOOGLE_SIGNIN_MODE
ARG NEXT_PUBLIC_BRANDFETCH_CLIENT_ID
ARG NEXT_PUBLIC_WHATSAPP_NUMBER
ARG NEXT_PUBLIC_WHATSAPP_DEFAULT_MESSAGE

ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_MEDIA_URL=$NEXT_PUBLIC_MEDIA_URL \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY \
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN \
    NEXT_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID \
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET \
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID \
    NEXT_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID \
    NEXT_PUBLIC_FIREBASE_AUTH_PERSISTENCE=$NEXT_PUBLIC_FIREBASE_AUTH_PERSISTENCE \
    NEXT_PUBLIC_GOOGLE_SIGNIN_MODE=$NEXT_PUBLIC_GOOGLE_SIGNIN_MODE \
    NEXT_PUBLIC_BRANDFETCH_CLIENT_ID=$NEXT_PUBLIC_BRANDFETCH_CLIENT_ID \
    NEXT_PUBLIC_WHATSAPP_NUMBER=$NEXT_PUBLIC_WHATSAPP_NUMBER \
    NEXT_PUBLIC_WHATSAPP_DEFAULT_MESSAGE=$NEXT_PUBLIC_WHATSAPP_DEFAULT_MESSAGE \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

# Fail fast with a clear message if required build args were not passed
# (Firebase otherwise crashes the build with "auth/invalid-api-key").
RUN missing=""; \
    for v in NEXT_PUBLIC_API_BASE_URL NEXT_PUBLIC_SITE_URL \
             NEXT_PUBLIC_FIREBASE_API_KEY NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN \
             NEXT_PUBLIC_FIREBASE_PROJECT_ID NEXT_PUBLIC_FIREBASE_APP_ID; do \
      eval "val=\${$v:-}"; [ -n "$val" ] || missing="$missing $v"; \
    done; \
    if [ -n "$missing" ]; then \
      echo "ERROR: missing build arguments:$missing"; \
      echo "Set them as BUILD-TIME ARGUMENTS (docker --build-arg), e.g. in Dokploy:"; \
      echo "  Application -> Environment -> Build-time Arguments, then redeploy."; \
      exit 1; \
    fi; \
    echo "Build args OK (API: $NEXT_PUBLIC_API_BASE_URL, Firebase project: $NEXT_PUBLIC_FIREBASE_PROJECT_ID)"

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build


# ---------- runtime ----------
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
