FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG GOOGLE_CLIENT_ID=""
ARG POCKETBASE_URL="https://api.reximon.lab"
RUN mkdir -p src/environments && \
    printf "export const environment = { googleClientId: '%s', pocketbaseUrl: '%s' };\n" "$GOOGLE_CLIENT_ID" "$POCKETBASE_URL" > src/environments/environment.ts
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/my-academic-os/browser /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
