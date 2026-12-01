FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data && chown node:node /data
WORKDIR /app
COPY batch-service/package*.json ./batch-service/
RUN npm ci --prefix batch-service --omit=dev
COPY batch-service/*.mjs batch-service/upload.html ./batch-service/
COPY creator-studio/analyzer.js creator-studio/creator-verdict.js creator-studio/opening-analysis.js creator-studio/provenance.js creator-studio/batch-review.js creator-studio/batch-queue.js ./creator-studio/
COPY creator-studio/package.json ./creator-studio/
USER node
CMD ["node", "batch-service/server.mjs"]
