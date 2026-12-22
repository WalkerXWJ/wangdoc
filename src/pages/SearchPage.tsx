import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar, EmptyState } from '../components/ui'
import { IconBack, IconChevron, IconSearch } from '../components/Icons'
import { BOOKS, flatChapters } from '../lib/catalog'
import { pathToRoute, backTo } from '../lib/utils'

interface Hit {
  path: string
  title: string
  bookName: string
  color: string
  idx: number
  total: number
}

const ALL: Hit[] = BOOKS.flatMap((b) => {
  const list = flatChapters(b)
  return list.map((c, i) => ({
    path: c.path,
    title: c.title,
    bookName: b.name,
    color: b.color,
    idx: i + 1,
    total: list.length,
  }))
})

export function SearchPage() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q.trim()), 120)
    return () => window.clearTimeout(t)
  }, [q])

  const hits = useMemo(() => {
    const key = debounced.toLowerCase()
    if (!key) return []
    return ALL.filter(
      (h) => h.title.toLowerCase().includes(key) || h.bookName.toLowerCase().includes(key),
    ).slice(0, 80)
  }, [debounced])

  const grouped = useMemo(() => {
    const map = new Map<string, Hit[]>()
    for (const h of hits) {
      const arr = map.get(h.bookName) || []
      arr.push(h)
      map.set(h.bookName, arr)
    }
    return [...map.entries()]
  }, [hits])

  return (
    <div className="page">
      <AppBar
        title="搜索章节"
        left={
          <button className="icon-btn" onClick={() => backTo(navigate, '/')} aria-label="返回">
            <IconBack />
          </button>
        }
      />

      <div className="searchbar">
        <IconSearch width={18} height={18} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索章节名，如「数组」「Promise」「事件」"
          inputMode="search"
          enterKeyHint="search"
        />
        {q ? (
          <button onClick={() => setQ('')} style={{ color: 'var(--text-3)', fontSize: 18 }}>
            ×
          </button>
        ) : null}
      </div>

      {!debounced ? (
        <div className="prose" style={{ paddingTop: 24 }}>
          <p style={{ color: 'var(--text-3)', fontSize: 12.5 }}>
            共 {ALL.length} 个章节的标题可在本地检索，无需联网。正文内搜索请在阅读时使用浏览器查找。
          </p>
        </div>
      ) : hits.length === 0 ? (
        <EmptyState icon={<IconSearch />} title="没有匹配的章节" hint="换个关键词试试，或直接浏览书架目录" />
      ) : (
        grouped.map(([bookName, list]) => (
          <div key={bookName}>
            <div className="section-title">
              <b style={{ fontSize: 14 }}>{bookName}</b>
              <span>{list.length} 个结果</span>
            </div>
            <div className="list" style={{ margin: '0 16px' }}>
              {list.map((h) => (
                <button
                  key={h.path}
                  className="row"
                  style={{ width: '100%' }}
                  onClick={() => navigate(`/read?p=${encodeURIComponent(pathToRoute(h.path))}`)}
                >
                  <span
                    className="book-tag"
                    style={{ background: h.color, margin: 0, width: 34, textAlign: 'center' }}
                  >
                    {h.idx}
                  </span>
                  <div className="row-main">
                    <div className="row-title">{h.title}</div>
                    <div className="row-desc">
                      第 {h.idx} / {h.total} 节
                    </div>
                  </div>
                  <span className="row-chevron">
                    <IconChevron />
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))
      )}
      <div style={{ height: 24 }} />
    </div>
  )
}
