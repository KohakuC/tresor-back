FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3000

# Node runs the .ts files directly (type stripping): no build step.
CMD ["node", "src/server.ts"]
