import { useEffect, useRef, useState } from 'react'
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { TabBar } from './components/TabBar'
import { Toaster } from './components/ui'
import { SettingsProvider } from './lib/settings'
import { ShelfPage } from './pages/ShelfPage'
import { BookPage } from './pages/BookPage'
import { ReaderPage } from './pages/ReaderPage'
import { SearchPage } from './pages/SearchPage'
import { FavoritesPage } from './pages/FavoritesPage'
import { HistoryPage } from './pages/HistoryPage'
import { MinePage } from './pages/MinePage'
import { AboutPage } from './pages/AboutPage'
import { LicensePage } from './pages/LicensePage'
import { IconList } from './components/Icons'
import { runBackHandler } from './lib/backstack'

const TAB_ROUTES = ['/', '/favorites', '/history', '/mine']

function OfflineBanner() {
  const [offline, setOffline] = useState(!navigator.onLine)
  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (!offline) return null
  return <div className="offline-bar">当前无网络 · 仅可阅读已缓存的章节</div>
}

/**
 * 原生返回键 / 侧滑手势：
 * 1. 只在挂载时注册一次监听（此前按 pathname 依赖反复注册，容易出现多个监听叠加，一次返回退两层）；
 * 2. 当前路由用 ref 读取，避免闭包里的旧值；
 * 3. 首页直接退出应用。
 */
function NativeBackHandler() {
  const navigate = useNavigate()
  const location = useLocation()
  const pathRef = useRef(location.pathname)
  pathRef.current = location.pathname

  useEffect(() => {
    let remove: (() => void) | undefined
    ;(async () => {
      try {
        const { Capacitor } = await import('@capacitor/core')
        if (!Capacitor.isNativePlatform()) return
        const { App } = await import('@capacitor/app')
        const handle = await App.addListener('backButton', ({ canGoBack }) => {
          // 有弹层（目录抽屉 / 排版面板）时先关弹层
          if (runBackHandler()) return
          const path = pathRef.current
          if (path === '/') {
            App.exitApp()
          } else if (canGoBack && window.history.length > 1) {
            navigate(-1)
          } else {
            navigate('/', { replace: true })
          }
        })
        remove = () => handle.remove()
      } catch {
        /* Web 环境忽略 */
      }
    })()
    return () => remove?.()
  }, [navigate])
  return null
}

function Shell() {
  const location = useLocation()
  const showTab = TAB_ROUTES.includes(location.pathname)

  return (
    <div className="app-shell">
      <OfflineBanner />
      <NativeBackHandler />
      <Routes>
        <Route path="/" element={<ShelfPage />} />
        <Route path="/book/:slug" element={<BookPage />} />
        <Route path="/read" element={<ReaderPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/mine" element={<MinePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/license" element={<LicensePage />} />
        <Route
          path="*"
          element={
            <div className="empty">
              <IconList />
              <p>页面不存在</p>
            </div>
          }
        />
      </Routes>
      {showTab ? <TabBar /> : null}
      <Toaster />
    </div>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </SettingsProvider>
  )
}
