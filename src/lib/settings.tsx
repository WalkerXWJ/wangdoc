import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ReaderTheme = 'light' | 'sepia' | 'eye' | 'dark'
/** 外观：跟随系统 / 指定主题 */
export type ThemeMode = 'system' | ReaderTheme
/** 内容来源：随包离线资源（默认） / 在线阅读 */
export type ContentSource = 'bundled' | 'online'

export interface Settings {
  themeMode: ThemeMode
  source: ContentSource
  fontSize: number // px
  lineHeight: number
  paragraphGap: number // em
  fontFamily: 'sans' | 'serif'
  showHint: boolean
  /** 在线阅读时自动缓存正文，默认开启，保证“读过的可离线” */
  autoCache: boolean
}

const DEFAULTS: Settings = {
  themeMode: 'system',
  source: 'bundled',
  fontSize: 17,
  lineHeight: 1.85,
  paragraphGap: 1.1,
  fontFamily: 'sans',
  showHint: true,
  autoCache: true,
}

const KEY = 'wangdoc.settings.v1'

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  reset: () => void
  resolvedTheme: ReaderTheme
}

const SettingsContext = createContext<Ctx>({
  settings: DEFAULTS,
  update: () => {},
  reset: () => {},
  resolvedTheme: 'light',
})

function read(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULTS
    const saved = JSON.parse(raw) as Partial<Settings> & { theme?: ReaderTheme; followSystem?: boolean }
    const merged: Settings = { ...DEFAULTS, ...saved } as Settings
    // 旧版本只有 theme + followSystem，迁移到 themeMode
    if (!saved.themeMode) {
      merged.themeMode = saved.followSystem === false && saved.theme ? saved.theme : 'system'
    }
    if (!saved.source) merged.source = 'bundled'
    return merged
  } catch {
    return DEFAULTS
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(read)
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings))
  }, [settings])

  const resolvedTheme: ReaderTheme =
    settings.themeMode === 'system' ? (systemDark ? 'dark' : 'light') : settings.themeMode

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = resolvedTheme
    const meta = document.querySelector('meta[name="theme-color"]')
    const color =
      resolvedTheme === 'dark' ? '#12141a' : resolvedTheme === 'sepia' ? '#f6ecd9' : resolvedTheme === 'eye' ? '#e3edda' : '#ffffff'
    meta?.setAttribute('content', color)
  }, [resolvedTheme])

  useEffect(() => {
    document.documentElement.style.setProperty('--reader-font-size', `${settings.fontSize}px`)
    document.documentElement.style.setProperty('--reader-line-height', String(settings.lineHeight))
    document.documentElement.style.setProperty('--reader-para-gap', `${settings.paragraphGap}em`)
    document.documentElement.style.setProperty(
      '--reader-font-family',
      settings.fontFamily === 'serif'
        ? '"Songti SC","Noto Serif SC",Georgia,"Times New Roman",serif'
        : '-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",system-ui,sans-serif',
    )
  }, [settings.fontSize, settings.lineHeight, settings.paragraphGap, settings.fontFamily])

  const value = useMemo<Ctx>(
    () => ({
      settings,
      resolvedTheme,
      update: (patch) => setSettings((s) => ({ ...s, ...patch })),
      reset: () => setSettings(DEFAULTS),
    }),
    [settings, resolvedTheme],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  return useContext(SettingsContext)
}
