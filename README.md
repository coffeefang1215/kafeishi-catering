# 咖飞狮 KAFEISHI · 智能点餐与餐饮管理系统

前后端分离仓库，包含 **微信小程序客户端（`frontend/`）**、**Node.js 商家后台与 API 服务（`backend/`）** 与 **手机/平板端 App 工程（`mobile-app/`）**。

> 📦 如需直接下载分别打包好的压缩包或安卓安装包，请前往本仓库 **[Releases v1.0.0](https://github.com/coffeefang1215/kafeishi-catering/releases/tag/v1.0.0)** 下载 `kafeishi-frontend.zip`、`kafeishi-backend.zip`、`kafeishi-mobile-app.zip` 与 `kafeishi-admin-v1.0.0.apk`。

---

## 目录结构

| 目录 | 说明 | 核心功能 |
| :--- | :--- | :--- |
| `frontend/` | 微信小程序用户端（Taro 4 + React + TypeScript，含已编译 `dist/`） | 门店自取/堂食/外送、手冲咖啡风味与水温选择、需预约商品下单时段选择、加料与单多选规格、会员/卡券/积分/邀请返佣、iPad 横竖屏适配（`resizable: true`） |
| `backend/` | Node.js 后端服务 + 商家管理端（电脑 / 手机 / iPad 自适应） | 小程序实时 UI 装修与品牌 Logo 更换、菜品/分类/详情/加料/手冲参数/预约规则配置、KDS 厨显看板、云打印小票、分销佣金设置、扫码/手机端安装中心（`/app`） |
| `mobile-app/` | 商家端移动 App 工程（Capacitor 6 Android & iOS Xcode 工程） | 离线资源壳 + 动态服务器连接配置，支持打包 Android APK 与 iOS Xcode 编译 |

---

## 快速启动

### 1. 启动后端与管理端（`backend/`）
```bash
cd backend
npm install
node server/index.js
```
- 电脑管理后台：`http://127.0.0.1:3880/admin`（默认账号 `admin` / 密码 `123456`）
- 手机端扫码下载与安装引导页：`http://127.0.0.1:3880/app`

### 2. 编译与预览小程序前端（`frontend/`）
```bash
cd frontend
npm install
npm run build:weapp
```
- 使用 **微信开发者工具** 导入 `frontend/` 目录即可直接预览与真机调试（正式上线前请将 `frontend/src/config/index.ts` 中的 `apiUrl` 修改为已备案的 HTTPS 域名）。

### 3. 移动 App 工程（`mobile-app/`）
- **Android**：已附带构建完成的调试版安装包（见 Release `kafeishi-admin-v1.0.0.apk`），或配置好 JDK 17 + Android SDK 34 后运行 `npm install && npm run cap:sync`。
- **iOS**：使用 Mac 打开 `mobile-app/ios/App/App.xcworkspace` 即可通过 Xcode 构建与真机运行。
