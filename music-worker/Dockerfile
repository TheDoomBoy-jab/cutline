FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg chromium libnss3 libatk-bridge2.0-0 libgbm1 xvfb xauth \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY music-worker/package*.json ./music-worker/
RUN npm ci --prefix music-worker --omit=dev
COPY music-worker/*.mjs ./music-worker/
RUN mkdir -p /data/profile /data/temp && chown -R node:node /data
USER node
ENV CUTLINE_MUSIC_PROFILE=/data/profile CUTLINE_MUSIC_TEMP=/data/temp CUTLINE_MUSIC_CHROME_PATH=/usr/bin/chromium CUTLINE_MUSIC_HOST=0.0.0.0
CMD ["sh", "-c", "rm -f /data/profile/Singleton* && exec xvfb-run -a node music-worker/server.mjs"]
