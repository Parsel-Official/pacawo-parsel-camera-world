FROM public.ecr.aws/docker/library/node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
COPY migrations ./migrations
COPY scripts/migrate.js ./scripts/migrate.js
COPY scripts/seed-geography.js ./scripts/seed-geography.js
COPY data/geography.json ./data/geography.json
ENV HOST=0.0.0.0
ENV PORT=4317
USER node
EXPOSE 4317
HEALTHCHECK --interval=15s --timeout=4s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:4317/health/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["npm", "start"]
