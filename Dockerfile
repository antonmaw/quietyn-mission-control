FROM python:3.12-slim@sha256:df5f432ededef71dda688441d1e57f631b2427541ac6cce5cf65da41745d3f76
WORKDIR /app
COPY . /app
RUN useradd --system --uid 10001 --home /app --shell /usr/sbin/nologin mc \
    && mkdir -p /app/data \
    && ln -s data/settings/config.json /app/config.json \
    && ln -s data/settings/.env /app/.env \
    && chown -R mc:mc /app \
    && chmod +x /app/docker-entrypoint.sh
ENV MC_HOST=0.0.0.0 MC_PORT=8787 MC_DEMO=1
EXPOSE 8787
ENTRYPOINT ["/app/docker-entrypoint.sh"]
