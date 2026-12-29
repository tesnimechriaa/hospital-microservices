FROM nginxinc/nginx-unprivileged:alpine
COPY frontend/default.conf.template /etc/nginx/templates/default.conf.template
COPY interface.html /usr/share/nginx/html/index.html
EXPOSE 8080