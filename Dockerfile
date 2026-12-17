# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 FLY_STANDALONE=1
COPY package.json package-lock.json ./
RUN node --version && npm --version && npm ci --include=dev --no-audit --no-fund
COPY . .
ARG SITE_URL
ARG NEXT_PUBLIC_TURNSTILE_SITE_KEY
RUN npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8080
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p /data .next/cache && chown node:node /data .next/cache && command -v setpriv
EXPOSE 8080
# Newly mounted Fly volumes belong to root. Run the Next.js server as node.
CMD ["sh", "-c", "chown node:node /data && exec setpriv --reuid=node --regid=node --init-groups node server.js"]
