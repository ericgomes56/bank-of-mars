FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY frontend frontend
RUN npm run build && npm prune --omit=dev
FROM node:24-alpine
LABEL org.opencontainers.image.source="https://github.com/ericgomes56/bank-of-mars"
RUN apk upgrade --no-cache && apk add --no-cache openssl \
    && rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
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
