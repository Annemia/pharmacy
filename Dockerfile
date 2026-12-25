FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build:css
RUN npm run build:js

EXPOSE 3000

CMD ["npm", "start"]