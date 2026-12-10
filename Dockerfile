# Etapa 1: compilar TypeScript (aqui si se necesitan las dependencias de desarrollo).
FROM node:22-alpine AS build
RUN apk add --no-cache openssl
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma
COPY prisma.config.ts tsconfig.json ./
RUN npx prisma generate
COPY src ./src
RUN npm run build

# Etapa 2: imagen final, solo con lo necesario para correr.
FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN npx prisma generate
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
# Al arrancar: primero aplica las migraciones pendientes y despues inicia la API.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
