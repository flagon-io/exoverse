# The public site by itself: docker build -f .docker/www.Dockerfile -t exoverse-www .
FROM node:26-slim AS build
WORKDIR /src
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY web/www/package.json web/www/
COPY web/comic/package.json web/comic/
RUN npm install -g pnpm@12.27.0 && pnpm install --frozen-lockfile --filter @exoverse/www...
COPY web/comic web/comic
COPY web/www web/www
COPY content/comics content/comics
COPY docs/guide docs/guide
RUN pnpm --filter @exoverse/www build

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /src/web/www/.next/standalone ./
COPY --from=build /src/web/www/.next/static ./web/www/.next/static
COPY --from=build /src/web/www/public ./web/www/public
COPY --from=build /src/content/comics ./content/comics
COPY --from=build /src/docs/guide ./docs/guide
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD ["node", "-e", "fetch('http://127.0.0.1:3000/livez').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "web/www/server.js"]
