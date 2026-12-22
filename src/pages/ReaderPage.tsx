import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Sheet } from '../components/ui'
import {
  IconArrowLeft,
  IconArrowRight,
  IconBack,
  IconChevron,
  IconList,
  IconStar,
  IconStarFill,
  IconType,
  IconWifiOff,
} from '../components/Icons'
import { readBundledChapter, readCachedChapter, refreshChapter } from '../lib/chapterService'
import { findBookByPath, flatChapters, normalizePath, ORIGIN, type Book } from '../lib/catalog'
import {
  getHistory,
  isFavorite,
  putHistory,
  removeFavorite,
  toggleFavorite,
  type CachedChapter,
  type HistoryRecord,
} from '../lib/db'
import { useSettings, type ReaderTheme } from '../lib/settings'
import { pushBackHandler } from '../lib/backstack'
import { clamp, routeToPath } from '../lib/utils'
import { toast } from '../lib/toast'

const THEMES: { key: ReaderTheme; label: string }[] = [
  { key: 'light', label: '日间' },
  { key: 'sepia', label: '羊皮纸' },
  { key: 'eye', label: '护眼' },
  { key: 'dark', label: '夜间' },
]

export function ReaderPage() {
  const [params] = useSearchParams()
  const route = params.get('p') || ''
  const path = routeToPath(route)
  const navigate = useNavigate()
  const { settings, update } = useSettings()

  const [chapter, setChapter] = useState<CachedChapter | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'offline'>('loading')
  const [chrome, setChrome] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [fav, setFav] = useState(false)
  const [progress, setProgress] = useState(0)
  const [hint, setHint] = useState('')

  const contentRef = useRef<HTMLDivElement>(null)
  const saveTimer = useRef<number>()
  const lastScrollTop = useRef(0)
  const restoredRef = useRef(false)
  const pendingRatio = useRef<number | null>(null)
  const chapterRef = useRef<CachedChapter | null>(null)

  const book: Book | undefined = useMemo(() => findBookByPath(path), [path])

  /* ---------- 弹层接管系统返回键：先关抽屉/面板，再退出阅读 ---------- */
  useEffect(() => {
    if (!drawer && !sheet) return
    return pushBackHandler(() => {
      if (drawer) setDrawer(false)
      else if (sheet) setSheet(false)
      return true
    })
  }, [drawer, sheet])

  /* ---------- 保存阅读记录 ---------- */
  const persist = useCallback(
    (ratio: number, percent: number) => {
      const ch = chapterRef.current
      if (!ch) return
      const rec: HistoryRecord = {
        path: ch.path,
        title: ch.title,
        bookSlug: ch.bookSlug,
        bookName: ch.bookName,
        updatedAt: Date.now(),
        scrollRatio: ratio,
        readPercent: percent,
      }
      putHistory(rec)
    },
    [],
  )

  /* ---------- 加载章节：缓存优先，联网只做后台刷新 ---------- */
  useEffect(() => {
    let aborted = false
    const ctrl = new AbortController()
    setState('loading')
    setChapter(null)
    chapterRef.current = null
    restoredRef.current = false
    pendingRatio.current = null
    window.scrollTo(0, 0)

    type Kindle = 'bundled' | 'cache' | 'fresh'
    const apply = (ch: CachedChapter, kind: Kindle) => {
      chapterRef.current = ch
      setChapter(ch)
      setState('ready')
      if (!navigator.onLine) {
        setHint(kind === 'bundled' ? '离线阅读 · 来自随包内容' : '离线阅读 · 来自本地缓存')
      }
    }

    ;(async () => {
      isFavorite(path).then(setFav).catch(() => {})

      const onlineMode = settings.source === 'online'

      // 0) 随包资源：默认内容来源，装完就能离线读全站
      const bundled = await readBundledChapter(path)
      if (aborted) return
      if (bundled && !onlineMode) {
        apply(bundled, 'bundled')
        return
      }

      // 1) 本地缓存优先，其次随包内容兜底
      const cached = await readCachedChapter(path)
      if (aborted) return
      if (cached) apply(cached, 'cache')
      else if (bundled) apply(bundled, 'bundled')

      // 2) 无网络：有兜底内容就收工，没有才报错
      if (!navigator.onLine) {
        if (!cached && !bundled) setState('offline')
        return
      }

      // 3) 在线阅读模式：联网拉最新版，静默替换（保留当前阅读位置）
      try {
        const fresh = await refreshChapter(path, {
          autoCache: settings.autoCache,
          signal: ctrl.signal,
          timeoutMs: 12000,
        })
        if (aborted) return
        const prev = cached ?? bundled
        if (!prev) {
          apply(fresh, 'fresh')
        } else if (fresh.html !== prev.html) {
          const max = document.documentElement.scrollHeight - window.innerHeight
          pendingRatio.current = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0
          apply(fresh, 'fresh')
        }
      } catch {
        if (aborted) return
        if (!cached && !bundled) setState(navigator.onLine ? 'error' : 'offline')
      }
    })()

    return () => {
      aborted = true
      ctrl.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, settings.source])

  /* ---------- 渲染后恢复滚动位置 + 代码复制按钮 ---------- */
  useEffect(() => {
    if (state !== 'ready' || !chapter) return
    let cancelled = false

    // 给每个 pre 套上 .code-block 并加复制按钮
    const root = contentRef.current
    if (root) {
      root.querySelectorAll('pre').forEach((pre) => {
        if (pre.parentElement?.classList.contains('code-block')) return
        const wrap = document.createElement('div')
        wrap.className = 'code-block'
        pre.parentNode?.insertBefore(wrap, pre)
        wrap.appendChild(pre)
        const btn = document.createElement('button')
        btn.className = 'copy-btn'
        btn.textContent = '复制'
        btn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(pre.textContent || '')
            btn.textContent = '已复制'
            window.setTimeout(() => (btn.textContent = '复制'), 1200)
          } catch {
            btn.textContent = '复制失败'
          }
        })
        wrap.appendChild(btn)
      })
    }

    // 正文被线上版本替换后，回到原来的位置
    if (pendingRatio.current != null) {
      const ratio = pendingRatio.current
      pendingRatio.current = null
      requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        window.scrollTo(0, max * ratio)
      })
      return
    }
    if (restoredRef.current) return

    ;(async () => {
      const rec = await getHistory(path)
      if (cancelled) return
      const ratio = rec?.scrollRatio ?? 0
      const percent = rec?.readPercent ?? 0
      if (ratio > 0.01) {
        // 等一帧，确保字体/图片完成布局
        requestAnimationFrame(() => {
          const max = document.documentElement.scrollHeight - window.innerHeight
          window.scrollTo(0, max * ratio)
          restoredRef.current = true
        })
      } else {
        restoredRef.current = true
      }
      // 打开即记录：保证“读过就有记录”，即使没有任何滚动
      persist(ratio, percent)
    })()

    return () => {
      cancelled = true
    }
  }, [state, chapter, path])

  /* ---------- 滚动：进度、显隐工具栏、记录 ---------- */
  useEffect(() => {
    if (state !== 'ready') return

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const top = window.scrollY
      const ratio = max > 0 ? clamp(top / max, 0, 1) : 0
      const readPercent = Math.round(ratio * 100)
      setProgress(readPercent)

      if (restoredRef.current && max > 200) {
        const delta = top - lastScrollTop.current
        if (delta > 6 && top > 120) setChrome(false)
        else if (delta < -6) setChrome(true)
      }
      lastScrollTop.current = top

      window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => persist(ratio, readPercent), 600)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(saveTimer.current)
      const max = document.documentElement.scrollHeight - window.innerHeight
      const ratio = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0
      persist(ratio, Math.round(ratio * 100))
    }
  }, [state, persist])

  useEffect(() => {
    if (!settings.showHint) return
    if (localStorage.getItem('wangdoc.hintSeen')) return
    localStorage.setItem('wangdoc.hintSeen', '1')
    setHint('轻点页面任意处，呼出目录与工具栏')
  }, [settings.showHint])

  useEffect(() => {
    if (!hint) return
    const t = window.setTimeout(() => setHint(''), 2600)
    return () => window.clearTimeout(t)
  }, [hint])

  /* ---------- 正文内链接 ---------- */
  const onContentClick = (e: React.MouseEvent) => {
    const target = (e.target as HTMLElement).closest('a')
    if (!target) return
    const href = target.getAttribute('href') || ''
    e.preventDefault()
    e.stopPropagation()
    if (/^#|^\.\.?#/.test(href) || href.startsWith('#')) {
      const id = decodeURIComponent(href.replace(/^.*#/, ''))
      const el = contentRef.current?.querySelector(`[id="${CSS.escape(id)}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    const inner = normalizePath(href, path)
    if (inner) {
      navigate(`/read?p=${encodeURIComponent(inner.replace(ORIGIN + '/', '').replace(/\/$/, ''))}`, {
        replace: true,
      })
    } else {
      window.open(href, '_blank', 'noopener')
    }
  }

  const toggleFav = async () => {
    const ch = chapter
    if (!ch) return
    if (fav) {
      await removeFavorite(ch.path)
      setFav(false)
      toast('已取消收藏')
    } else {
      await toggleFavorite({
        path: ch.path,
        title: ch.title,
        bookSlug: ch.bookSlug,
        bookName: ch.bookName,
        createdAt: Date.now(),
      })
      setFav(true)
      toast('已收藏，可在「收藏」中快速打开')
    }
  }

  /**
   * 切换章节：用 replace 覆盖当前历史记录。
   * 否则连续翻 N 章会压 N 层历史，系统返回手势就要退 N 次才能离开阅读器（表现为"返回=上一章"）。
   */
  const go = (target?: string) => {
    if (!target) return
    navigate(`/read?p=${encodeURIComponent(target.replace(ORIGIN + '/', '').replace(/\/$/, ''))}`, {
      replace: true,
    })
  }

  /** 返回上一层：优先走浏览器历史，没有历史时回到所属书籍页 */
  const leave = () => {
    if (window.history.length > 1) navigate(-1)
    else if (book) navigate(`/book/${book.slug}`, { replace: true })
    else navigate('/', { replace: true })
  }

  const bookList = book ? flatChapters(book) : []
  const currentIdx = bookList.findIndex((c) => c.path === path)

  const toggleChrome = () => {
    const sel = window.getSelection()
    if (sel && sel.toString().length > 0) return
    setChrome((v) => !v)
  }

  return (
    <div className="reader" onClick={toggleChrome}>
      <div className="progress-top" style={{ width: `${progress}%` }} />

      {/* 顶栏 */}
      <div className={`reader-topbar${chrome ? ' show' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="reader-topbar-inner">
          <button className="icon-btn" onClick={leave} aria-label="返回">
            <IconBack />
          </button>
          <div className="reader-topbar-title">
            {chapter?.title ||
              (state === 'error' ? '加载失败' : state === 'offline' ? '尚未缓存' : '加载中')}
            <small>
              {currentIdx >= 0 ? `第 ${currentIdx + 1} / ${bookList.length} 节` : (chapter?.bookName || book?.name || '网道')}
            </small>
          </div>
          <button className="icon-btn" onClick={() => setDrawer(true)} aria-label="目录">
            <IconList />
          </button>
        </div>
      </div>

      {/* 正文 */}
      <div className="reader-content" ref={contentRef} onClick={onContentClick}>
        {state === 'loading' ? (
          <div>
            <div className="skeleton skeleton-line" style={{ width: '58%', height: 26 }} />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton skeleton-line" style={{ width: `${92 - i * 6}%` }} />
            ))}
            <div className="skeleton" style={{ height: 120, marginTop: 8 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton skeleton-line" style={{ width: `${88 - i * 5}%`, marginTop: 14 }} />
            ))}
          </div>
        ) : state === 'ready' && chapter ? (
          <>
            <div className="chapter-head" style={{ marginBottom: 26 }}>
              <div style={{ fontSize: 11, letterSpacing: '0.12em', color: 'var(--text-3)', marginBottom: 8 }}>
                {(chapter.bookName || book?.name || '王道文档').toUpperCase()}
                {currentIdx >= 0 ? ` · 第 ${currentIdx + 1} / ${bookList.length} 节` : ''}
              </div>
            </div>
            <div dangerouslySetInnerHTML={{ __html: chapter.html }} />
            <div
              style={{
                margin: '40px 0 0',
                padding: '18px 0 0',
                borderTop: '1px solid var(--border)',
                fontSize: 12,
                color: 'var(--text-3)',
                lineHeight: 1.7,
              }}
            >
              本文来自网道项目（WangDoc.com），采用 CC BY-SA 3.0 协议，转载请注明“来自网道项目”。
              <div style={{ marginTop: 6 }}>
                原文地址：<a href={chapter.path} target="_blank" rel="noreferrer">{chapter.path}</a>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={(e) => {
                  e.stopPropagation()
                  go(chapter.prevPath)
                }}
                disabled={!chapter.prevPath}
              >
                <IconArrowLeft width={18} height={18} /> 上一章
              </button>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={(e) => {
                  e.stopPropagation()
                  go(chapter.nextPath)
                }}
                disabled={!chapter.nextPath}
              >
                下一章 <IconArrowRight width={18} height={18} />
              </button>
            </div>
          </>
        ) : (
          <div className="empty" style={{ paddingTop: 120 }}>
            <IconWifiOff />
            <p>{state === 'offline' ? '此章节尚未缓存，需要联网阅读' : '加载失败，请检查网络'}</p>
            <small>{path.replace(ORIGIN, '')}</small>
            <div style={{ marginTop: 20, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); location.reload() }}>
                重试
              </button>
              <button
                className="btn btn-ghost"
                onClick={(e) => {
                  e.stopPropagation()
                  window.open(path, '_blank', 'noopener')
                }}
              >
                浏览器打开
              </button>
              <button className="btn btn-ghost" onClick={(e) => { e.stopPropagation(); leave() }}>
                返回
              </button>
            </div>
          </div>
        )}
      </div>

      {hint ? <div className="reader-hint">{hint}</div> : null}

      {/* 底栏 */}
      <div className={`reader-toolbar${chrome ? ' show' : ''}`} onClick={(e) => e.stopPropagation()}>
        <button className="tool" onClick={() => go(chapter?.prevPath)} disabled={!chapter?.prevPath} style={{ opacity: chapter?.prevPath ? 1 : 0.4 }}>
          <IconArrowLeft />
          <span>上一章</span>
        </button>
        <button className="tool" onClick={() => setDrawer(true)}>
          <IconList />
          <span>目录</span>
        </button>
        <button className={`tool${fav ? ' on' : ''}`} onClick={toggleFav}>
          {fav ? <IconStarFill /> : <IconStar />}
          <span>{fav ? '已收藏' : '收藏'}</span>
        </button>
        <button className="tool" onClick={() => setSheet(true)}>
          <IconType />
          <span>排版</span>
        </button>
        <button className="tool" onClick={() => go(chapter?.nextPath)} disabled={!chapter?.nextPath} style={{ opacity: chapter?.nextPath ? 1 : 0.4 }}>
          <IconArrowRight />
          <span>下一章</span>
        </button>
      </div>

      {/* 目录抽屉 */}
      {drawer ? (
        <>
          <div className="scrim" onClick={() => setDrawer(false)} />
          <div className="drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <h2>{book?.name || chapter?.bookName || '目录'}</h2>
              <p>
                {book
                  ? `共 ${bookList.length} 节 · 当前第 ${currentIdx + 1} 节 · 已读 ${progress}%`
                  : '本文章节'}
              </p>
            </div>
            <div className="drawer-body">
              {book ? (
                <BookToc book={book} current={path} onPick={(p) => { setDrawer(false); go(p) }} />
              ) : (
                <div className="toc">
                  {(chapter?.toc || []).map((t) => (
                    <button
                      key={t.id}
                      className="toc-item"
                      onClick={() => {
                        setDrawer(false)
                        const el = contentRef.current?.querySelector(`[id="${CSS.escape(t.id)}"]`)
                        el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                    >
                      <span className="name" style={{ paddingLeft: (t.depth - 2) * 12 }}>
                        {t.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      ) : null}

      {/* 排版面板 */}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="阅读排版">
        <div className="field">
          <div className="field-label">
            <span>主题</span>
            <span>{settings.themeMode === 'system' ? '跟随系统深浅色' : '固定主题'}</span>
          </div>
          <div className="segmented">
            {THEMES.map((t) => (
              <button
                key={t.key}
                className={settings.themeMode === t.key ? 'on' : ''}
                onClick={() => update({ themeMode: t.key })}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            className="row"
            style={{ marginTop: 10, padding: '10px 0', width: '100%' }}
            onClick={() => update({ themeMode: settings.themeMode === 'system' ? 'light' : 'system' })}
          >
            <div className="row-main">
              <div className="row-title" style={{ fontSize: 14 }}>
                跟随系统深浅色
              </div>
              <div className="row-desc">系统切换深色模式时自动适配</div>
            </div>
            <span style={{ color: settings.themeMode === 'system' ? 'var(--brand)' : 'var(--text-3)', fontSize: 13 }}>
              {settings.themeMode === 'system' ? '已开启' : '已关闭'}
            </span>
          </button>
        </div>

        <div className="field">
          <div className="field-label">
            <span>字号</span>
            <span>{settings.fontSize}px</span>
          </div>
          <div className="stepper">
            <button onClick={() => update({ fontSize: clamp(settings.fontSize - 1, 13, 26) })}>A-</button>
            <span className="val" style={{ fontSize: settings.fontSize }}>
              复杂的技术，简单的讲解
            </span>
            <button onClick={() => update({ fontSize: clamp(settings.fontSize + 1, 13, 26) })}>A+</button>
          </div>
        </div>

        <div className="field">
          <div className="field-label">
            <span>行高</span>
            <span>{settings.lineHeight.toFixed(2)}</span>
          </div>
          <div className="segmented">
            {[1.6, 1.75, 1.85, 2.0].map((v) => (
              <button key={v} className={settings.lineHeight === v ? 'on' : ''} onClick={() => update({ lineHeight: v })}>
                {v === 1.6 ? '紧凑' : v === 1.75 ? '适中' : v === 1.85 ? '舒展' : '宽松'}
              </button>
            ))}
          </div>
        </div>

        <div className="field" style={{ marginBottom: 0 }}>
          <div className="field-label">
            <span>字体</span>
          </div>
          <div className="segmented">
            <button className={settings.fontFamily === 'sans' ? 'on' : ''} onClick={() => update({ fontFamily: 'sans' })}>
              黑体
            </button>
            <button className={settings.fontFamily === 'serif' ? 'on' : ''} onClick={() => update({ fontFamily: 'serif' })}>
              宋体
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}

/** 阅读器的书籍目录：按分区折叠、显示已读进度、当前章节高亮 */
function BookToc({ book, current, onPick }: { book: Book; current: string; onPick: (p: string) => void }) {
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const list = flatChapters(book)
  const idxOf = new Map(list.map((c, i) => [c.path, i + 1]))

  const render = (nodes: typeof book.tree, depth = 0): JSX.Element => (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {nodes.map((n) => {
        if (n.children?.length) {
          const isClosed = closed[n.id]
          return (
            <li key={n.id} className="toc-group">
              <button
                className="toc-group-head"
                onClick={() => setClosed((s) => ({ ...s, [n.id]: !s[n.id] }))}
              >
                <span style={{ flex: 1 }}>{n.title}</span>
                <span className={`chev${isClosed ? '' : ' open'}`} style={{ display: 'flex' }}>
                  <IconChevron width={14} height={14} />
                </span>
              </button>
              {isClosed ? null : render(n.children, depth + 1)}
            </li>
          )
        }
        return (
          <li key={n.id}>
            <button className={`toc-item${n.path === current ? ' current' : ''}`} onClick={() => onPick(n.path)}>
              <span className="idx">{idxOf.get(n.path)}</span>
              <span className="name">{n.title}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )

  return <div className="toc">{render(book.tree)}</div>
}
