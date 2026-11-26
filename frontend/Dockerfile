# ── Stage 1: Build React app ───────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Install dependencies (cached layer — only re-runs if package.json changes)
COPY package*.json ./
RUN npm install

# Copy source and build for production
COPY public/ ./public/
COPY src/    ./src/
RUN npm run build
# Output: /app/build — optimised static files (HTML, CSS, JS bundles)

# ── Stage 2: Serve with Nginx ──────────────────────────────
FROM nginx:alpine

# Remove the default Nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy our config TEMPLATE — nginx:alpine automatically runs envsubst
# on any file in /etc/nginx/templates/ at container startup,
# substituting ${BACKEND_HOST} and ${BACKEND_PORT} with real values
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

# Copy the built React app into Nginx's web root
COPY --from=builder /app/build /usr/share/nginx/html

EXPOSE 80

# Default CMD from nginx:alpine image handles startup + envsubst automatically
