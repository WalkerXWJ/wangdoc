# iOS 版打包与安装说明

## 先说结论

iOS 的安装包（`.ipa`）**必须在 macOS + Xcode 上编译并签名**才能生成，这台云端 Linux 机器既没有 Apple 工具链，也没有你的开发者证书，所以本轮交付的是**已配置好的 Xcode 工程 + 一条命令出包的脚本**，而不是现成的 `.ipa`。你在任意一台 Mac 上照下面三步，大约 5 分钟就能拿到能装进 iPhone 的安装包。

工程已完成的部分（不需要再改）：

| 项目 | 状态 |
| --- | --- |
| Bundle ID | `com.wangdoc.reader`（如需上架请改成你自己的反向域名） |
| 显示名称 | 网道阅读器 |
| 版本 | 1.0.0（build 7），与 Android 对齐 |
| 最低系统 | iOS 13.0 |
| 图标 | 1024×1024 满幅、无透明通道（App Store 硬性要求），与官网图标一致 |
| 启动图 | 白底 + 居中新图标，全部分辨率 |
| 屏幕方向 | 锁定竖屏（阅读器形态） |
| 状态栏 | iOS 上保留系统状态栏并改为覆盖式，安全区用 `env(safe-area-inset-*)`，内容不会钻到灵动岛/刘海下 |
| 联网 | 已把 `contentInset` 设为 `never`，避免原生再加一层内边距把版式顶歪 |
| 离线内容 | 256 章正文随包（`ios/App/App/public/content`，约 8.4MB 同步进 App 本体） |

## 路线 A：有 Mac（推荐，能出真正可安装的 ipa）

1. 装环境

	- Xcode 15 或更新（App Store 装），首次打开同意协议，并让它装完 iOS 平台组件
	- CocoaPods：`sudo gem install cocoapods`（或 `brew install cocoapods`）

2. 解压源码包，进目录装依赖、生成工程

	```bash
	cd wangdoc-app
	npm install
	npm run build
	npx cap sync ios
	cd ios/App && pod install && cd ../..
	```

3. 在 Xcode 里签一次名（只需做一次）

	```bash
	npx cap open ios
	```

	打开后：左侧选 **App** target → **Signing & Capabilities** → 勾选 *Automatically manage signing* → **Team** 选你的 Apple ID（免费账号也行）→ 如果 Bundle Identifier 报冲突，把 `com.wangdoc.reader` 改成 `com.你的名字.wangdoc`。

4. 出安装包

	- 想直接装到自己手机：Xcode 顶部选你的 iPhone → 点 ▶️ 运行。首次运行后要在 iPhone 的「设置 → 通用 → VPN与设备管理」里信任你的开发者证书；免费 Apple ID 签的 App **7 天后过期**，需重连电脑再跑一次。
	- 想拿到一个 `.ipa` 文件分发：直接跑脚本

		```bash
		bash scripts/ios-build.sh          # Development 签名，可装自己或已登记的设备
		bash scripts/ios-build.sh appstore # 出上传 App Store Connect 的包
		```

		产物在 `build/ios/ipa/`，用 Xcode 的 Devices and Simulators 面板拖进手机，或用 AirDrop / AltStore / Sideloadly 安装。

## 路线 B：没有 Mac

- **租云 Mac**：MacinCloud、MacStadium、Codemagic 都行，登录后按路线 A 走一遍即可，Codemagic 还能直接连你的 Git 仓库自动出 ipa。
- **让有 Mac 的同事代打**：把源码包给他，他按路线 A 第 2～4 步操作，签名用他自己的开发者账号，产出的 ipa 可以直接 AirDrop 给你（前提是你的设备 UDID 已登记，或走 TestFlight）。
- **先用 PWA 顶上**：`npm run build` 之后的 `dist/` 是完整可离线运行的站点（已含 Service Worker + 随包正文）。把它丢到任意静态托管（Cloudflare Pages / Vercel / 自己的服务器），iPhone 用 Safari 打开 → 分享 → **添加到主屏幕**，图标、全屏、离线阅读都能用，只是没有原生壳。

## 为什么这里做不出 ipa

编译 iOS App 需要 Apple 的 SDK 和 `codesign`，二者只在 macOS 上提供；未签名的 ipa 在真机上会被系统直接拒绝安装。所以本轮能交付的天花板就是「工程 + 一键脚本 + 签名参数」，签名那一步必须落在你的账号上。

## 首次上真机后建议重点验证

- 顶部：刘海/灵动岛机型上标题栏文字不被遮住，底部 Tab 不压 home 指示条
- 阅读器里连续「下一章」后侧滑返回，应一次性退回书籍详情页（换章走 `replace`，不堆历史）
- 断网后打开已缓存章节，正文与代码块正常
- 深色模式：系统切换时状态栏文字颜色跟随（浅色底深字 / 深色底浅字）
