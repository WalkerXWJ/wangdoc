import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '../components/ui'
import { IconChevron, IconInfo, IconStar, IconTrash } from '../components/Icons'
import { cacheStats, clearChapterCache, listFavorites, listHistory } from '../lib/db'
import { BUNDLED_COUNT } from '../lib/chapterService'
import { formatBytes } from '../lib/utils'
import { useSettings, type ThemeMode } from '../lib/settings'
import { toast } from '../lib/toast'

const THEME_OPTIONS: { key: ThemeMode; label: string }[] = [
  { key: 'system', label: '跟随系统' },
  { key: 'light', label: '日间' },
  { key: 'sepia', label: '羊皮纸' },
  { key: 'eye', label: '护眼' },
  { key: 'dark', label: '夜间' },
]

function Toggle({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      onClick={onToggle}
      aria-label={label}
      aria-pressed={on}
      style={{
        width: 48,
        height: 28,
        borderRadius: 999,
        background: on ? 'var(--brand)' : 'var(--surface-2)',
        border: on ? '1px solid transparent' : '1px solid var(--border)',
        position: 'relative',
        transition: 'background .2s',
        flex: 'none',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: on ? 3 : 2,
          left: on ? 23 : 3,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,.24)',
          transition: 'left .2s var(--ease)',
        }}
      />
    </button>
  )
}

export function MinePage() {
  const navigate = useNavigate()
  const { settings, update } = useSettings()
  const [stats, setStats] = useState({ count: 0, bytes: 0 })
  const [favCount, setFavCount] = useState(0)
  const [readCount, setReadCount] = useState(0)
  const [confirmClear, setConfirmClear] = useState(false)
  const online = settings.source === 'online'

  const refresh = useCallback(async () => {
    const [s, f, h] = await Promise.all([cacheStats(), listFavorites(), listHistory()])
    setStats(s)
    setFavCount(f.length)
    setReadCount(h.length)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const onClearCache = async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    await clearChapterCache()
    await refresh()
    setConfirmClear(false)
    toast('已清空本地缓存')
  }

  return (
    <div className="page">
      <AppBar title="我的" />

      <div className="about-hero" style={{ paddingBottom: 0 }}>
        <img className="about-logo" src="./icons/icon-192.png" alt="网道" />
        <h1>网道阅读器</h1>
        <p>v1.0.0 · 非官方第三方阅读器 · 全站离线随包</p>
      </div>

      <div className="container" style={{ marginTop: 18 }}>
        <div className="card stat-strip">
          {[
            { k: '随包章节', v: BUNDLED_COUNT },
            { k: '本地缓存', v: stats.count },
            { k: '收藏', v: favCount },
            { k: '已读', v: readCount },
          ].map((s) => (
            <div key={s.k} className="stat-cell">
              <div className="stat-num">{s.v}</div>
              <div className="stat-cap">{s.k}</div>
            </div>
          ))}
        </div>
        <p className="hint-line">全站 {BUNDLED_COUNT} 节正文已随安装包发布，装好断网也能读</p>
      </div>

      <div className="section-title">
        <b>内容来源</b>
        <span>{online ? '在线阅读' : '随包内容'}</span>
      </div>
      <div className="container">
        <div className="list">
          <div className="row">
            <div className="row-main">
              <div className="row-title">在线阅读</div>
              <div className="row-desc">
                {online
                  ? '正在从 wangdoc.com 获取最新正文'
                  : '关闭时使用安装包内的随包内容，开启后拉取站点最新版本'}
              </div>
            </div>
            <Toggle
              on={online}
              label="切换在线阅读"
              onToggle={() => {
                update({ source: online ? 'bundled' : 'online' })
                toast(online ? '已切换为随包内容' : '已开启在线阅读')
              }}
            />
          </div>
        </div>
      </div>

      <div className="section-title">
        <b>阅读偏好</b>
      </div>
      <div className="container">
        <div className="list">
          <div className="row">
            <div className="row-main">
              <div className="row-title">自动缓存读过的章节</div>
              <div className="row-desc">
                {online ? '在线阅读的正文会自动存到本地，断网可继续读' : '仅在开启在线阅读时生效'}
              </div>
            </div>
            <Toggle
              on={settings.autoCache}
              label="切换自动缓存"
              onToggle={() => update({ autoCache: !settings.autoCache })}
            />
          </div>
          <div className="row">
            <div className="row-main">
              <div className="row-title">缓存管理</div>
              <div className="row-desc">
                本地缓存 {stats.count} 节 · {formatBytes(stats.bytes)}
              </div>
            </div>
            <button
              className="btn btn-ghost"
              style={{ height: 34, padding: '0 12px', fontSize: 13, color: confirmClear ? 'var(--danger)' : undefined }}
              onClick={onClearCache}
            >
              <IconTrash width={16} height={16} style={{ marginRight: 4 }} />
              {confirmClear ? '确认清空' : '清空缓存'}
            </button>
          </div>
        </div>
      </div>

      <div className="section-title">
        <b>外观</b>
        <span>{settings.themeMode === 'system' ? '跟随系统' : '固定主题'}</span>
      </div>
      <div className="container">
        <div className="list">
          <div className="row-stack">
            <div className="row-main">
              <div className="row-title">主题</div>
              <div className="row-desc">默认跟随系统设置，系统切到夜间时自动变暗</div>
            </div>
            <div className="segmented wrap">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.key}
                  className={settings.themeMode === t.key ? 'on' : ''}
                  onClick={() => update({ themeMode: t.key })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="section-title">
        <b>关于</b>
      </div>
      <div className="container">
        <div className="list">
          <button className="row" onClick={() => navigate('/about')}>
            <span className="row-icon" style={{ color: 'var(--brand)' }}>
              <IconInfo />
            </span>
            <div className="row-main">
              <div className="row-title">关于网道</div>
              <div className="row-desc">互联网开发文档计划 · 自由使用 · 开放源码</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </button>
          <button className="row" onClick={() => navigate('/license')}>
            <span className="row-icon" style={{ color: 'var(--success)' }}>
              <IconStar />
            </span>
            <div className="row-main">
              <div className="row-title">开放协议与署名</div>
              <div className="row-desc">CC BY-SA 3.0 · 与网道遵循相同协议</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </button>
          <button className="row" onClick={() => navigate('/favorites')}>
            <span className="row-icon" style={{ color: 'var(--text-2)' }}>
              <IconStar />
            </span>
            <div className="row-main">
              <div className="row-title">我的收藏</div>
              <div className="row-desc">{favCount} 个章节</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </button>
        </div>
        <p className="footer-note">
          本站内容版权归网道项目所有，依据 CC BY-SA 3.0 协议使用
          <br />
          应用本身同样以 CC BY-SA 3.0 协议开放
        </p>
      </div>
    </div>
  )
}
