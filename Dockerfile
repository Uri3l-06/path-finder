ARG NODE_IMAGE=node:24.24.0-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
FROM ${NODE_IMAGE} AS base
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY frontend/package.json ./frontend/package.json

FROM base AS backend-dependencies
RUN pnpm install --prod --filter path-finder-backend --frozen-lockfile

FROM base AS frontend-dependencies
RUN pnpm install --frozen-lockfile

FROM backend-dependencies AS backend
COPY src ./src
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]

FROM frontend-dependencies AS frontend-build
COPY frontend ./frontend
RUN pnpm --filter path-finder-frontend build

FROM nginxinc/nginx-unprivileged@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03 AS frontend
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html
EXPOSE 8080
