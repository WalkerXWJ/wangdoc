import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AppBar } from '../components/ui'
import { IconBack, IconCheck, IconChevron, IconDownload, IconStar, IconStarFill } from '../components/Icons'
import { bookProgress, findBookBySlug, flatChapters, type ChapterNode } from '../lib/catalog'
import { cachedPaths, isFavorite, kvSet, listHistory, toggleFavorite, type HistoryRecord } from '../lib/db'
import { downloadBook, isBundled } from '../lib/chapterService'
import { useSettings } from '../lib/settings'
import { pathToRoute, backTo } from '../lib/utils'
import { toast } from '../lib/toast'

export function BookPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const book = findBookBySlug(slug)
  const { settings } = useSettings()
  const bundledMode = settings.source === 'bundled'

  const [cached, setCached] = useState<Set<string>>(new Set())
  const [history, setHistory] = useState<HistoryRecord[]>([])
  const [fav, setFav] = useState(false)
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const [progress, setProgress] = useState<{ done: number; total: number; failed: number } | null>(null)
  const stopRef = useRef(false)

  const refresh = useCallback(async () => {
    const [c, h] = await Promise.all([cachedPaths(), listHistory()])
    setCached(c)
    setHistory(h)
  }, [])

  useEffect(() => {
    refresh()
    if (book) isFavorite(book.homepage).then(setFav)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh, book])

  if (!book) {
    return (
      <div className="page">
        <AppBar title="教程不存在" left={<button className="icon-btn" onClick={() => navigate('/')}><IconBack /></button>} />
      </div>
    )
  }

  const list = flatChapters(book)
  const readSet = new Set(history.map((h) => h.path))
  const percentMap = new Map(history.map((h) => [h.path, h.readPercent]))
  const prog = bookProgress(book, readSet, percentMap)
  const bookHistory = history.filter((h) => h.bookSlug === book.slug).sort((a, b) => b.updatedAt - a.updatedAt)
  const last = bookHistory[0]
  const cachedInBook = list.filter((c) => cached.has(c.path)).length
  const allCached = cachedInBook >= list.length

  const open = (path: string) => {
    navigate(`/read?p=${encodeURIComponent(pathToRoute(path))}`)
  }

  const startDownload = async () => {
    stopRef.current = false
    setProgress({ done: 0, total: list.length, failed: 0 })
    const res = await downloadBook(
      book,
      (p) => setProgress({ done: p.done, total: p.total, failed: p.failed }),
      () => stopRef.current,
    )
    setProgress(null)
    await refresh()
    toast(res.failed > 0 ? `下载完成，${res.failed} 节失败可重试` : '整本已缓存，可离线阅读')
  }

  const toggleFav = async () => {
    const now = await toggleFavorite({
      path: book.homepage,
      title: book.name,
      bookSlug: book.slug,
      bookName: book.name,
      createdAt: Date.now(),
    })
    setFav(now)
    toast(now ? '已收藏这本教程' : '已取消收藏')
  }

  const indexOf = new Map(list.map((c, i) => [c.path, i + 1]))

  const renderNodes = (nodes: ChapterNode[], depth = 0) => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {nodes.map((node) => {
        if (node.children?.length) {
          const isClosed = closed[node.id]
          return (
            <li key={node.id} className="toc-group">
              <button
                className="toc-group-head"
                onClick={() => setClosed((s) => ({ ...s, [node.id]: !s[node.id] }))}
              >
                <span style={{ flex: 1 }}>{node.title}</span>
                <span style={{ color: 'var(--text-3)', fontSize: 11 }}>
                  {node.children.length} 节
                </span>
                <span className={`chev${isClosed ? '' : ' open'}`} style={{ display: 'flex' }}>
                  <IconChevron width={14} height={14} />
                </span>
              </button>
              {isClosed ? null : renderNodes(node.children, depth + 1)}
            </li>
          )
        }
        const idx = indexOf.get(node.path)
        const isRead = readSet.has(node.path)
        return (
          <li key={node.id}>
            <button className="toc-item" onClick={() => open(node.path)}>
              <span className="idx">{idx ?? '·'}</span>
              <span className="name" style={{ color: isRead ? 'var(--text-2)' : undefined }}>
                {node.title}
              </span>
              {!bundledMode && cached.has(node.path) ? <span className="badge-offline" title="已缓存" /> : null}
              {isRead ? <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{percentMap.get(node.path) ?? 0}%</span> : null}
            </button>
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className="page">
      <AppBar
        title={book.name}
        subtitle={`${book.chapterCount} 节 · 已读 ${prog.percent}%`}
        left={
          <button className="icon-btn" onClick={() => backTo(navigate, '/')} aria-label="返回">
            <IconBack />
          </button>
        }
        right={
          <button className="icon-btn" onClick={toggleFav} aria-label="收藏">
            {fav ? <IconStarFill style={{ color: 'var(--brand)' }} /> : <IconStar />}
          </button>
        }
      />

      <div className="book-hero">
        <span className="book-tag" style={{ background: book.color }}>
          {book.slug.toUpperCase()}
        </span>
        <h1>{book.name}</h1>
        <p>{book.intro || '来自网道项目的开源技术文档。'}</p>
        <div className="hero-stats">
          <div className="stat">
            <b>{book.chapterCount}</b>
            <span>章节</span>
          </div>
          <div className="stat">
            <b>{prog.read}</b>
            <span>已读</span>
          </div>
          <div className="stat">
            <b>{bundledMode ? list.filter((c) => isBundled(c.path)).length : cachedInBook}</b>
            <span>{bundledMode ? '随包离线' : '已缓存'}</span>
          </div>
        </div>
      </div>

      <div className="actions">
        <button
          className="btn btn-primary"
          onClick={() => {
            const target = last?.path ?? book.tree[0]?.path ?? book.homepage
            if (last?.path) kvSet('lastRead', last.path)
            open(target)
          }}
        >
          {last ? '继续阅读' : '开始阅读'}
        </button>
        <button
          className="btn btn-ghost"
          disabled={bundledMode || !!progress}
          onClick={() => (progress ? (stopRef.current = true) : startDownload())}
        >
          {bundledMode ? (
            <>
              <IconCheck width={18} height={18} style={{ color: 'var(--success)' }} /> 已随包离线
            </>
          ) : progress ? (
            <>
              {progress.done}/{progress.total} · 停止
            </>
          ) : allCached ? (
            <>
              <IconCheck width={18} height={18} style={{ color: 'var(--success)' }} /> 已缓存
            </>
          ) : (
            <>
              <IconDownload width={18} height={18} /> 缓存整本
            </>
          )}
        </button>
      </div>

      {progress ? (
        <div className="container" style={{ marginTop: 10 }}>
          <div className="mini-bar" style={{ height: 4 }}>
            <i style={{ width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%` }} />
          </div>
        </div>
      ) : null}

      <div className="section-title">
        <b>目录</b>
        <span>点章节开始阅读</span>
      </div>

      <div className="card" style={{ margin: '0 8px 24px' }}>
        {renderNodes(book.tree)}
      </div>
    </div>
  )
}
