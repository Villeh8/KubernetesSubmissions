FROM node:26-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --omit=dev

COPY index.js .

USER node

CMD ["node", "index.js"]