FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend frontend
RUN npm run build && npm prune --omit=dev
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/dist dist
COPY --from=build /app/node_modules node_modules
COPY backend backend
COPY scripts/health.js scripts/health.js
COPY database database
COPY package.json .
RUN mkdir /data && chown 1000:0 /data && chmod 0770 /data
ENV NODE_ENV=production DATA_DIR=/data PORT=8443
USER 1000
EXPOSE 8443
CMD ["node","backend/server.js"]
