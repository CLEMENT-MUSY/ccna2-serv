# Étape 1 : Build Frontend + Backend
FROM node:24-slim AS builder
WORKDIR /app

COPY package.json ./
COPY server/package.json server/package-lock.json* ./server/
COPY client/package.json client/package-lock.json* ./client/

RUN npm --prefix server ci || npm --prefix server install
RUN npm --prefix client ci || npm --prefix client install

COPY server/tsconfig.json ./server/
COPY server/src ./server/src
COPY client ./client

RUN npm --prefix server run build
RUN npm --prefix client run build

# Étape 2 : Image de production légère
FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4000

COPY server/package.json server/package-lock.json* ./server/
RUN npm --prefix server install --omit=dev

COPY --from=builder /app/server/dist ./server/dist
COPY server/data/ccna2_questions.json ./server/data/ccna2_questions.json
COPY --from=builder /app/client/dist ./client/dist
COPY client/public/images ./client/public/images

EXPOSE 4000
CMD ["node", "server/dist/index.js"]
