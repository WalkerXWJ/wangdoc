import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/global.css'

// 移动端：禁掉双指缩放 / 双击缩放导致的手势误触（阅读器自带字号控制）
document.addEventListener(
  'gesturestart',
  (e) => {
    e.preventDefault()
  },
  { passive: false },
)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// 原生壳：全屏沉浸（所有界面都不显示状态栏的时间/电量）+ 隐藏启动图
;(async () => {
  try {
    const { Capacitor } = await import('@capacitor/core')
    if (!Capacitor.isNativePlatform()) return

    const isIOS = Capacitor.getPlatform() === 'ios'
    // Android：连状态栏一起隐藏（时间/电量都不显示）；iOS：状态栏保留，
    // 让 WKWebView 的 safe-area 正常上报，内容不会钻到刘海下面
    document.documentElement.classList.add(isIOS ? 'native-ios' : 'native-fullscreen')

    const { StatusBar, Style } = await import('@capacitor/status-bar')
    await StatusBar.setOverlaysWebView({ overlay: true })

    if (isIOS) {
      const dark = window.matchMedia('(prefers-color-scheme: dark)')
      const syncStyle = () =>
        StatusBar.setStyle({ style: dark.matches ? Style.Dark : Style.Light }).catch(() => {})
      await syncStyle()
      dark.addEventListener?.('change', syncStyle)
    } else {
      await StatusBar.setStyle({ style: Style.Default })
      await StatusBar.hide()
    }

    const { App } = await import('@capacitor/app')
    // 从后台返回、切屏后系统可能恢复状态栏，这里再隐藏一次
    await App.addListener('resume', () => {
      if (!isIOS) StatusBar.hide()
    })

    const { SplashScreen } = await import('@capacitor/splash-screen')
    await SplashScreen.hide()
  } catch {
    /* Web 环境忽略 */
  }
})()
