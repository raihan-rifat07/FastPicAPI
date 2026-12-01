FROM node:20-alpine
RUN apk add --no-cache ffmpeg chromium
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY . .
RUN node scripts/minify.mjs
ENV NODE_ENV=production
ENV CHROME_BIN=/usr/bin/chromium
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
