# Etape 1 : installer les bibliotheques
FROM node:22-alpine AS deps
WORKDIR /app/api-gateway
COPY api-gateway/package*.json ./
RUN npm ci --omit=dev

# Etape 2 : image finale
FROM node:22-alpine
WORKDIR /app/api-gateway
COPY proto /app/proto
COPY --from=deps /app/api-gateway/node_modules ./node_modules
COPY --chown=node:node api-gateway/src ./src
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
USER node
EXPOSE 3000
CMD ["node", "src/index.js"]
