FROM node:22-alpine AS build
WORKDIR /app

ARG VITE_API_URL=http://localhost:4000
ENV VITE_API_URL=${VITE_API_URL}

COPY package.json ./
COPY shared/package.json ./shared/
COPY client/package.json ./client/
RUN npm install --workspace=shared --workspace=client --include-workspace-root

COPY shared ./shared
COPY client ./client
RUN npm run build --workspace=shared && npm run build --workspace=client

FROM nginx:1.27-alpine
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
