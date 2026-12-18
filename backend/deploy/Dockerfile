FROM node:20-alpine

WORKDIR /app

# 复制独立后端所需文件（配合 backend 打包目录或根目录部署）
COPY package.json ./
RUN npm install --omit=dev --registry=https://registry.npmmirror.com

COPY server ./server
COPY admin ./admin
COPY assets ./assets

RUN mkdir -p /app/server/data /app/server/uploads

ENV PORT=3880
ENV NODE_ENV=production
EXPOSE 3880

CMD ["node", "server/index.js"]
