# Team mode. The database lives in /data, which must be a permanent volume.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Without the build tool. The optional packages for AI, single sign-on and PDF files are included.
RUN npm ci --omit=dev && npm cache clean --force
COPY backend ./backend
COPY src/core ./src/core
COPY content ./content
COPY --from=build /app/dist ./dist
RUN mkdir /data && chown node:node /data
USER node
ENV KAD_TEAM_HOST=0.0.0.0 KAD_TEAM_PORT=3000 KAD_DATA_DIR=/data
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node","--disable-warning=ExperimentalWarning","backend/server.mjs"]
