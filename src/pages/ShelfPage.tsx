import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar } from '../components/ui'
import { IconBook, IconChevron, IconSearch, IconWifiOff, IconArrowRight } from '../components/Icons'
import { BOOKS, bookProgress } from '../lib/catalog'
import { cachedPaths, listHistory, type HistoryRecord } from '../lib/db'
import { BUNDLED_COUNT } from '../lib/chapterService'
import { useSettings } from '../lib/settings'
import { pathToRoute } from '../lib/utils'

export function ShelfPage() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const bundledMode = settings.source === 'bundled'
  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [cached, setCached] = useState<Set<string>>(new Set())
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    const [h, c] = await Promise.all([listHistory(), cachedPaths()])
    setHistory(h)
    setCached(c)
    setReady(true)
  }, [])

  useEffect(() => {
    refresh()
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  const percentMap = new Map(history.map((h) => [h.path, h.readPercent]))
  const readSet = new Set(history.map((h) => h.path))
  const resume = history[0]

  const totalCached = cached.size

  return (
    <div className="page">
      <AppBar
        title="网道"
        subtitle="互联网开发文档 · 8 部教程"
        right={
          <button className="icon-btn" aria-label="搜索章节" onClick={() => navigate('/search')}>
            <IconSearch />
          </button>
        }
      />

      <div className="container">
        <p style={{ margin: '14px 0 0', color: 'var(--text-3)', fontSize: 12.5 }}>
          “复杂的技术，简单的讲解。”—— 全部内容来自网道项目，可自由使用
        </p>
      </div>

      {resume ? (
        <button
          className="resume"
          style={{ width: 'calc(100% - 32px)' }}
          onClick={() => navigate(`/read?p=${encodeURIComponent(pathToRoute(resume.path))}`)}
        >
          <div className="resume-label">继续阅读</div>
          <div className="resume-title">{resume.bookName}</div>
          <div className="resume-chapter">{resume.title}</div>
          <div className="resume-bar">
            <i style={{ width: `${Math.max(3, resume.readPercent)}%` }} />
          </div>
        </button>
      ) : (
        <div className="resume" style={{ width: 'calc(100% - 32px)' }}>
          <div className="resume-label">开始阅读</div>
          <div className="resume-title">选一本教程，随时离线看</div>
          <div className="resume-chapter">阅读记录、章节收藏与目录浏览都支持离线使用</div>
          <div className="resume-bar">
            <i style={{ width: '6%' }} />
          </div>
        </div>
      )}

      <div className="section-title">
        <b>全部教程</b>
        <span>
          {bundledMode
            ? `${BUNDLED_COUNT} 节随包离线`
            : totalCached > 0
              ? `已缓存 ${totalCached} 节`
              : '在线读取并自动缓存'}
        </span>
      </div>

      <div className="shelf">
        {BOOKS.map((book) => {
          const p = bookProgress(book, readSet, percentMap)
          return (
            <button key={book.slug} className="book-card" onClick={() => navigate(`/book/${book.slug}`)}>
              <div>
                <span className="book-tag" style={{ background: book.color }}>
                  {book.slug.toUpperCase()}
                </span>
                <h3>{book.name}</h3>
              </div>
              <div>
                <div className="book-meta">
                  <span>{book.chapterCount} 节</span>
                  <span>{p.percent > 0 ? `已读 ${p.percent}%` : '未开始'}</span>
                </div>
                <div className="mini-bar">
                  <i style={{ width: `${p.percent}%`, background: book.color }} />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <div className="container" style={{ marginTop: 8 }}>
        <button className="list" style={{ width: '100%', marginTop: 8 }} onClick={() => navigate('/about')}>
          <div className="row">
            <span style={{ color: 'var(--brand)', display: 'flex' }}>
              <IconBook />
            </span>
            <div className="row-main">
              <div className="row-title">关于网道与开放协议</div>
              <div className="row-desc">CC BY-SA 3.0 · 署名“来自网道项目” · 相同方式共享</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </div>
        </button>

        <div className="list" style={{ marginTop: 12 }}>
          <button className="row" style={{ width: '100%' }} onClick={() => navigate('/search')}>
            <span style={{ color: 'var(--text-2)', display: 'flex' }}>
              <IconSearch />
            </span>
            <div className="row-main">
              <div className="row-title">搜索 256 个章节</div>
              <div className="row-desc">本地检索标题，离线可用</div>
            </div>
            <span className="row-chevron">
              <IconArrowRight />
            </span>
          </button>
        </div>

        {!navigator.onLine ? (
          <div className="list" style={{ marginTop: 12 }}>
            <div className="row">
              <span style={{ color: 'var(--warning)', display: 'flex' }}>
                <IconWifiOff />
              </span>
              <div className="row-main">
                <div className="row-title">离线模式</div>
                <div className="row-desc">
                  {bundledMode ? '已随包提供全站正文，断网也能读' : '未缓存的章节需要联网后才能阅读'}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 11, margin: '20px 0 4px' }}>
          {ready ? '文档内容版权归网道项目所有，遵循 CC BY-SA 3.0' : '正在读取本地书架…'}
        </p>
      </div>
    </div>
  )
}
