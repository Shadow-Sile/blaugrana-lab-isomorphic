FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-15 gosu tini \
 && rm -rf /var/lib/apt/lists/* && pg_dropcluster 15 main
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY server.js bd.js index.html inici.sh ./
COPY public/ public/
COPY data/ data/
ENV PATH="/usr/lib/postgresql/15/bin:$PATH"
ENTRYPOINT ["tini", "--", "sh", "inici.sh"]
