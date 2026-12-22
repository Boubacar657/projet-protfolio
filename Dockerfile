FROM nginx:alpine

# Supprimer la configuration Nginx par défaut
RUN rm /etc/nginx/conf.d/default.conf

# Ajouter notre configuration Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier les fichiers du site
COPY . /usr/share/nginx/html

# Port utilisé par Render
EXPOSE 10000

# Démarrer Nginx au premier plan
CMD ["nginx", "-g", "daemon off;"]
