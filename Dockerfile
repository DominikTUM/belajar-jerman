# syntax=docker/dockerfile:1
# ---- Build frontend ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Runtime ----
FROM node:24-alpine
ENV NODE_ENV=production \
    PORT=3000 \
    NODE_OPTIONS=--disable-warning=ExperimentalWarning
WORKDIR /app
# patch OS packages of the base image
RUN apk upgrade --no-cache
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
# Server (TypeScript runs natively on Node 24), shared content/libs used by server + seed
COPY server ./server
COPY scripts/seed.ts ./scripts/seed.ts
COPY src/content ./src/content
COPY src/lib/morph.ts ./src/lib/morph.ts
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3000/api/health || exit 1
CMD ["node", "server/index.ts"]
