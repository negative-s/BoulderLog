# Build stage: Node installs the dependencies and runs "npm run build" (tsc + vite build).
# The API address is baked in here from .env.production.
FROM node:22-slim AS build
WORKDIR /src

# Install first, on its own layer, so a code change does not reinstall packages.
COPY package.json package-lock.json ./
RUN npm ci

COPY . ./
RUN npm run build

# Runtime stage: nginx serves the static files from dist/. No Node at runtime.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 80
