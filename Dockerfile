
FROM node:22-alpine

RUN apk add --no-cache nginx

WORKDIR /app

# Ajouter le serveur Node.js
COPY server.js /app/server.js

# Ajouter la configuration Nginx
COPY nginx.conf /etc/nginx/http.d/default.conf

# Ajouter les fichiers du site
COPY index.html style.css script.js data.json /usr/share/nginx/html/

RUN mkdir -p /run/nginx

EXPOSE 10000

# Démarrer Node.js et Nginx
CMD ["sh", "-c", "node /app/server.js & nginx -g 'daemon off;'"]
