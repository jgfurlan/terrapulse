FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Run Next.js in dev mode to allow hot-reloading in docker
CMD ["npm", "run", "dev"]
