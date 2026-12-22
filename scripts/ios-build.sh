#!/usr/bin/env bash
# 在 macOS 上一键构建「网道阅读器」iOS 安装包（.ipa）
# 用法：
#   bash scripts/ios-build.sh                # 出 Development 签名 ipa（装自己/朋友的真机）
#   bash scripts/ios-build.sh appstore       # 出 App Store 上传包
# 前置：macOS 13+、Xcode 15+（首次需打开一次 Xcode 同意协议并装好 iOS 平台）、CocoaPods
# 前提：在 Xcode 里为 App target 选好 Team（Signing & Capabilities → Team），Bundle ID 保持
#       com.wangdoc.reader 或改成你自己的反向域名，然后本脚本才能签名成功。

set -euo pipefail
cd "$(dirname "$0")/.."
MODE="${1:-development}"
BUILD_DIR="build/ios"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"

command -v xcodebuild >/dev/null || { echo "缺少 Xcode 命令行工具，先跑 xcode-select --install"; exit 1; }

echo "==> 1/5 安装依赖"
[ -d node_modules ] || npm install

echo "==> 2/5 构建前端 + 同步到 iOS 工程"
npm run build
npx cap sync ios

echo "==> 3/5 CocoaPods 安装原生依赖"
command -v pod >/dev/null || { echo "未安装 CocoaPods：sudo gem install cocoapods"; exit 1; }
(cd ios/App && pod install)

echo "==> 4/5 归档（Archive）"
mkdir -p "$BUILD_DIR"
xcodebuild \
  -workspace ios/App/App.xcworkspace \
  -scheme App \
  -configuration Release \
  -sdk iphoneos \
  -archivePath "$BUILD_DIR/WangDocReader.xcarchive" \
  -allowProvisioningUpdates \
  archive

echo "==> 5/5 导出 ipa"
cat > "$BUILD_DIR/ExportOptions.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>${MODE}</string>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>stripSwiftSymbols</key>
  <true/>
  <key>compileBitcode</key>
  <false/>
</dict>
</plist>
PLIST

xcodebuild -exportArchive \
  -archivePath "$BUILD_DIR/WangDocReader.xcarchive" \
  -exportPath "$BUILD_DIR/ipa" \
  -exportOptionsPlist "$BUILD_DIR/ExportOptions.plist" \
  -allowProvisioningUpdates

echo
echo "完成：$(ls "$BUILD_DIR"/ipa/*.ipa)"
echo "把 ipa 传到 iPhone 的方式：Xcode → Window → Devices and Simulators 拖入；或 AirDrop/AltStore/Sideloadly。"
