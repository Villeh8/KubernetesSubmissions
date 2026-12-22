FROM node:26-alpine
WORKDIR /usr/src/app
RUN mkdir shared && chown node:node shared
COPY index.js .
USER node
CMD ["node", "index.js"]