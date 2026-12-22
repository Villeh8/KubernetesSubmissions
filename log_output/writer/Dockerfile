FROM node:26-alpine
WORKDIR /usr/src/app
RUN mkdir files && chown node:node files
COPY index.js .
USER node
CMD ["node", "index.js"]