FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/

# Install all dependencies (including dev for building)
RUN npm install

# Copy source code
COPY shared/ shared/
COPY server/ server/
COPY client/ client/

# Build client (Vite)
RUN npm run build

# Seed the database with demo data
RUN npx tsx server/src/db/seed.ts

# Production settings
ENV NODE_ENV=production
ENV PORT=3001
ENV JWT_SECRET=change-me-in-production
ENV DB_PATH=./novacrm.db

EXPOSE 3001

CMD ["npx", "tsx", "server/src/index.ts"]
