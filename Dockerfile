# syntax=docker/dockerfile:1

FROM node:26.13.1-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:26.13.1-slim AS backend
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN cd tsp-output/server && npm ci && npm run build && npm prune --omit=dev

FROM node:26.13.1-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 FRONTEND_DIR=/app/frontend/dist
COPY --from=backend /app/backend/tsp-output/server /app/server
COPY --from=frontend /app/frontend/dist /app/frontend/dist
WORKDIR /app/server
EXPOSE 3000
CMD ["node", "dist/src/index.js"]
