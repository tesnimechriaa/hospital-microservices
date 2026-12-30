# Etape 1 : installer les bibliotheques
FROM node:22-alpine AS deps
WORKDIR /app/ms-patients
COPY ms-patients/package*.json ./
RUN npm ci --omit=dev

# Etape 2 : image finale
FROM node:22-alpine
WORKDIR /app/ms-patients
COPY proto /app/proto
COPY --from=deps /app/ms-patients/node_modules ./node_modules
COPY --chown=node:node ms-patients/src ./src
RUN mkdir /data && chown node:node /data
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
USER node
EXPOSE 50051
CMD ["node", "src/grpc/server.js"]
