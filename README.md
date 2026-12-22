# 网道阅读器（WangDoc Reader）

把 [网道 WangDoc.com](https://wangdoc.com/) 的 8 部中文开发文档封装成一个**移动端阅读 App**：书架、便捷目录、阅读记录、章节收藏、正文本地缓存与离线阅读，全部为手机阅读场景重新设计。

> 文档内容来自网道项目（WangDoc.com），采用 **CC BY-SA 3.0** 协议；本应用自身同样以 CC BY-SA 3.0 开放。

---

## 1. 功能一览

| 模块 | 说明 |
| --- | --- |
| 书架 | 8 部教程（HTML / JavaScript / ES6 / TypeScript / Web API / C 语言 / Bash / SSH）共 256 节；首页「继续阅读」卡片一键回到上次位置 |
| 目录 | 书籍详情页的分区目录（可折叠）+ 阅读器内抽屉目录（当前章节高亮、已读进度、已缓存标记） |
| 阅读器 | 重新排版正文；字号 13–26px、行高 4 档、黑体/宋体、日间/羊皮纸/护眼/夜间 4 套主题；代码块一键复制；章内标题跳转；上一章/下一章 |
| 阅读记录 | 打开即记录，滚动实时保存位置与百分比，按「今天/昨天/最近 7 天」分组，可单条删除或清空 |
| 章节收藏 | 章节级收藏，书架页的「收藏」Tab 集中管理，收藏的章节可离线打开 |
| 离线缓存 | 读过的章节自动存进 IndexedDB；也可「缓存整本」（4 并发，可中途停止），无网络时照常阅读，并有离线提示条 |
| 搜索 | 本地检索 256 个章节标题，离线可用 |
| 关于 | 网道介绍（目标 / 自由使用 / 开放源码）、CC BY-SA 3.0 署名要求与免责说明 |
| 外观 | 底部 4 Tab 导航、安全区适配、深浅色跟随系统、滚动显隐工具栏、骨架屏、Toast |

## 2. 技术栈

- **前端框架**：React 18 + TypeScript 5 + Vite 5（`base: './'`，同时适配 Web 与 Capacitor 的 `file://`/`https://localhost`）
- **路由**：react-router-dom 6（`HashRouter`，原生 WebView 中刷新不丢路由）
- **原生壳**：Capacitor 6（Android / iOS 共用一套 Web 代码；`@capacitor/app` 处理物理返回键，`@capacitor/status-bar`、`@capacitor/splash-screen` 处理状态栏与启动图）
- **本地存储**：IndexedDB（`idb` 8）——4 个对象仓库：`chapters`（正文缓存）、`history`（阅读记录）、`favorites`（收藏）、`kv`（设置 / 上次阅读）
- **正文解析与安全**：`DOMParser` 抽取站点 `<article class="content">`，`DOMPurify` 清洗后再渲染，脚本/iframe/内联事件全部剔除
- **PWA**：`vite-plugin-pwa`（Workbox）缓存应用外壳与站点静态资源，Web 端可「添加到主屏幕」
- **构建期工具**：`node-html-parser` 抓取各教程目录树，生成 `src/data/catalog.json`（书籍/章节清单随包发布，正文按需拉取）
- **样式**：手写 CSS 设计系统（CSS 变量 + 4 套主题令牌），无 UI 框架依赖，压缩后约 19 KB

## 3. 目录结构

```
wangdoc-app/
├─ src/
│  ├─ pages/            # 书架 / 书籍详情 / 阅读器 / 搜索 / 收藏 / 记录 / 我的 / 关于 / 协议
│  ├─ components/       # 图标、TabBar、通用 UI（顶栏、空状态、Toast、底部面板）
│  ├─ lib/
│  │  ├─ db.ts          # IndexedDB 模型与读写
│  │  ├─ catalog.ts     # 目录数据、章节拍平、正文解析与清洗
│  │  ├─ chapterService # 章节加载（缓存优先 + 联网刷新）、整本下载
│  │  ├─ settings.tsx   # 阅读偏好与主题（Context + localStorage）
│  │  └─ utils.ts       # 时间/体积格式化、路径换算
│  ├─ data/catalog.json # 构建期生成的书目与目录（256 节）
│  └─ styles/global.css # 设计令牌与全部组件样式
├─ scripts/build-catalog.mjs  # 目录抓取脚本（npm run catalog）
├─ scripts/build-content.mjs  # 全站正文抓取，生成随包离线资源（npm run content）
├─ public/              # 图标、favicon
├─ capacitor.config.ts  # 原生壳配置（appId / appName / webDir）
├─ docs/                # 打包说明、使用说明
└─ dist/                # 构建产物（可直接部署为 PWA）
```

## 4. 本地开发

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # 类型检查 + 生产构建，输出 dist/
npm run preview      # 预览 dist/
npm run catalog      # 重新抓取网道目录（站点改版后执行）
npm run content      # 重新抓取全站正文，生成 public/content 随包资源（约 8 MB）
```

## 5. 打包成 App

**已构建好的安装包**：`网道阅读器-v1.0.0.apk`（release 签名版，5.4 MB，Android 5.1+）。安装包内已带全部 256 节正文，装完断网即可阅读。
工程里已包含 `android/` 原生工程与签名配置，可直接复现构建：

```bash
cd android && ./gradlew assembleRelease
```

Android / iOS 的完整步骤、签名与上架注意事项见 **[docs/打包与发布说明.md](docs/打包与发布说明.md)**。

```bash
npx cap add android && npx cap sync android && npx cap open android
npx cap add ios     && npx cap sync ios     && npx cap open ios
```

## 6. 数据与隐私

- 无账号、无埋点、无广告 SDK、不加载站点统计脚本；
- 阅读记录、收藏、缓存与设置全部只存在本机（IndexedDB / localStorage），卸载即清除；
- 唯一的外部请求是读取 `wangdoc.com` 的正文页面与其静态资源。

## 7. 协议

- 文档内容：CC BY-SA 3.0，署名「来自网道项目（WangDoc.com）」，相同方式共享；
- 应用源码：CC BY-SA 3.0，可自由使用、修改、再分发，需保留署名并以相同协议发布。
