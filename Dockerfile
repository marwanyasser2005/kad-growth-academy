# Team mode. The database lives in /data, which must be a permanent volume.
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY backend ./backend
COPY src ./src
COPY dist ./dist
RUN mkdir /data && chown node:node /data
USER node
ENV NODE_ENV=production KAD_TEAM_HOST=0.0.0.0 KAD_TEAM_PORT=3000 KAD_DATA_DIR=/data
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node","backend/server.mjs"]
