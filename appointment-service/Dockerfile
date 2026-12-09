FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install -g npm@11 && npm ci --omit=dev

COPY src ./src

RUN addgroup -S nodejs && adduser -S nodeuser -G nodejs
USER nodeuser

EXPOSE 4001

CMD ["node", "src/server.js"]
