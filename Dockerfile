FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY public /srv
# L'empreinte des fichiers sert de version : chaque changement met à jour les téléphones.
RUN v=$(find /srv -type f | sort | xargs cat | sha256sum | cut -c1-12) \
 && sed -i "s/const VERSION = 'dev'/const VERSION = '$v'/" /srv/sw.js \
 && grep -q "'$v'" /srv/sw.js
