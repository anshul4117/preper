FROM node:22-alpine AS base
WORKDIR /app

COPY package.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
RUN npm install --workspace=shared --workspace=server --include-workspace-root

COPY shared ./shared
COPY server ./server
RUN npm run build --workspace=shared && npm run build --workspace=server

WORKDIR /app/server
EXPOSE 4000
CMD ["node", "dist/index.js"]
