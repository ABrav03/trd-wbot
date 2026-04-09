# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
WORKDIR /app

# ---- deps ----
FROM base AS deps
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev

# ---- build ----
FROM base AS builder
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- runtime ----
FROM base AS runtime
ENV NODE_ENV=production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./

RUN mkdir -p /app/sessions && chown -R appuser:appgroup /app/sessions

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "dist/main.js"]
