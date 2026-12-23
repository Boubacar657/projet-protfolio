FROM node:22-alpine

RUN apk add --no-cache nginx

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY nginx.conf /etc/nginx/http.d/default.conf

COPY index.html style.css script.js data.json ./
# Copier les autres ressources du site si nécessaire.

RUN mkdir -p /run/nginx

EXPOSE 10000

CMD ["sh", "-c", "node /app/server.js & nginx -g 'daemon off;'"]

