FROM oven/bun:1.4-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src
RUN bun run build

FROM oven/bun:1.4-alpine
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/app/data PORT=3000
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY tsconfig.json ./
COPY src/server ./src/server
COPY src/shared ./src/shared
COPY --from=build /app/dist ./dist
RUN mkdir -p data && chown bun:bun data
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD bun -e "process.exit((await fetch('http://localhost:${PORT}/health')).ok ? 0 : 1)"

# As PID 1, bun ignores SIGTERM and each stop or redeploy waits 10 s for SIGKILL. tini passes the signal on.
ENTRYPOINT ["/sbin/tini", "--"]

CMD ["bun", "src/server/index.ts"]
