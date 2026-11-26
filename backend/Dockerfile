# ── Stage 1: Install dependencies ─────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

# Copy package files first (better layer caching)
# If only source code changes, npm install is NOT re-run
COPY package*.json ./
RUN npm install --omit=dev

# ── Stage 2: Runtime image ─────────────────────────────────
FROM node:20-alpine
WORKDIR /app

# Copy installed modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source
COPY server.js ./
COPY db.js     ./

# App runs on this port (matches server.js default)
EXPOSE 3000

# Non-root user for security best practice
USER node

CMD ["node", "server.js"]
