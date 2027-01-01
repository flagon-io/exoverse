# The whole game in one container: the server, the client it hands out, the console, and a Postgres of its own for whoever names no other.
# EXOVERSE_ROLES makes the same image one part of several. See docs/server.md.
FROM node:26-slim AS client
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY web/play/package.json web/play/
COPY web/comic/package.json web/comic/
COPY web/sudo/package.json web/sudo/
RUN npm install -g pnpm@12.27.0 && pnpm install --frozen-lockfile --filter @exoverse/play... --filter @exoverse/sudo
COPY content content
COPY web/comic web/comic
COPY web/play web/play
# the film studio is type-checked along with the game, and draws the site's logo
COPY web/www/art web/www/art
RUN pnpm --filter @exoverse/play build
COPY web/sudo web/sudo
RUN pnpm --filter @exoverse/sudo build

FROM golang:1.27.5-bookworm AS server
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/ ./cmd/exoverse github.com/fergusstrange/embedded-postgres/v2/cmd/embedded-postgres

FROM postgres:18
# 99:100 is nobody:users on Unraid, who owns appdata. A Postgres wants its user to have a name.
RUN echo "exoverse:x:99:100:exoverse:/data:/usr/sbin/nologin" >> /etc/passwd && install -d -o 99 -g 100 -m 0750 /data
# whom to trust: without it no map service can be asked anything
COPY --from=server /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=server /out/ /usr/local/bin/
COPY --from=client /src/web/play/out /srv/game
COPY --from=client /src/web/sudo/out /srv/sudo
ENV DATA_DIR=/data EXOVERSE_CLIENT=/srv/game SUDO_CLIENT=/srv/sudo EXOVERSE_POSTGRES_BIN=/usr/lib/postgresql/18 EXOVERSE_POSTGRES_SUPERVISOR=/usr/local/bin/embedded-postgres \
    EXOVERSE_ADDR=:3000
USER 99:100
VOLUME /data
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --start-period=60s --interval=30s --timeout=5s CMD ["exoverse", "healthcheck"]
ENTRYPOINT ["exoverse"]
CMD ["serve"]
