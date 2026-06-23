FROM node:20-alpine

WORKDIR /app

# ── Layer 1: dependencies ───────────────────────────────────────────────────
# Copied separately so this layer is only invalidated when lockfile changes.
COPY package*.json ./
RUN npm ci

# ── Layer 2: Prisma client generation ──────────────────────────────────────
# Must run inside the container so the client binary targets Linux/musl.
# Schema is needed here; src/ is not.
COPY prisma ./prisma
RUN npx prisma generate

# ── Layer 3: application source ────────────────────────────────────────────
COPY src ./src

# Default entrypoint — overridden by docker-compose to prepend migrations.
CMD ["node", "src/main.js"]
