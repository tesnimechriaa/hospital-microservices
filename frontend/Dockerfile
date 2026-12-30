FROM nginxinc/nginx-unprivileged:alpine
USER root
RUN apk upgrade --no-cache brotli-libs
USER 101
COPY frontend/default.conf.template /etc/nginx/templates/default.conf.template
COPY interface.html /usr/share/nginx/html/index.html
EXPOSE 8080