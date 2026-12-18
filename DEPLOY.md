# 咖飞狮 KAFEISHI · 生产上线部署指南

本仓库已完成**后端鉴权（HMAC Token）**、**小程序 `wx.login` 登录**、**微信支付 V3 预留接口**与 **Docker + Nginx HTTPS 一键部署模板**，按以下 3 步即可完成线上部署与正式发布：

---

## 第一步：部署后端到云服务器（或微信云托管）

### 方式 A：自有云服务器（Docker 一键启动 + HTTPS）
1. 在 GitHub Release 下载 `kafeishi-backend.zip` 解压到云服务器（如 `/opt/kafeishi-backend`）。
2. 复制配置模板并修改密码和密钥：
   ```bash
   cp server/.env.example server/.env
   nano server/.env
   ```
   - 必填修改：`ADMIN_PASSWORD`（强密码）、`AUTH_SECRET`（32位以上随机字符）、`WX_APPSECRET`（小程序 AppSecret）。
   - 如已开通微信支付商户号，填入 `WX_MCH_ID`、`WX_APIV3_KEY`、`WX_SERIAL_NO`、`WX_PRIVATE_KEY`、`WX_NOTIFY_URL`。
3. 将域名的 SSL 证书放到 `deploy/certs/fullchain.pem` 和 `deploy/certs/privkey.pem`，修改 `deploy/nginx.conf` 中的 `your-domain.com` 为你的备案域名后启动：
   ```bash
   cd deploy
   docker compose up -d --build
   ```
4. 浏览器打开 `https://你的域名/admin`（或 `/app` 扫码下载/安装手机端）确认可用。

### 方式 B：微信云托管（免独立域名备案）
1. 在微信公众平台开通「微信云托管」，新建服务并将 `backend/` 目录（含 `deploy/Dockerfile`）上传部署，环境变量写入 `server/.env.example` 中的配置。
2. 云托管会自动分配官方合规的 HTTPS 公网域名。

---

## 第二步：构建生产版微信小程序 & 上传提审

1. 使用你的公网 HTTPS 域名重新编译小程序前端（无需改源码，直接传环境变量）：
   ```powershell
   $env:TARO_APP_API_URL = "https://你的域名"
   npm run build:weapp
   ```
2. 登录 **微信公众平台 -> 开发管理 -> 开发设置 -> 服务器域名**，将 `https://你的域名` 加入 `request`、`uploadFile`、`downloadFile` 合法域名。
3. 打开 **微信开发者工具** 导入本项目，确认真机测试正常后点击右上角 **上传**，在微信公众平台设为体验版实测无误后 **提交审核 -> 发布上线**。

---

## 第三步：手机端后台 App 切换公网地址
- **Android / iOS 手机 App**：无需重新编译安装包，打开已安装的「咖飞狮商家后台」App，在登录页或右上角 `⚙` 中把服务器地址改为 `https://你的域名` 并点「测试连接」保存即可（正式对外分发建议使用自己生成的 Release `.keystore` 重新签名打包 APK）。
