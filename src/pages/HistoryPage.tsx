import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar, EmptyState } from '../components/ui'
import { IconClock, IconTrash } from '../components/Icons'
import { clearHistory, deleteHistory, listHistory, type HistoryRecord } from '../lib/db'
import { dayBucket, formatRelative, pathToRoute } from '../lib/utils'
import { toast } from '../lib/toast'

export function HistoryPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<HistoryRecord[]>([])
  const [loaded, setLoaded] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const refresh = useCallback(async () => {
    setItems(await listHistory())
    setLoaded(true)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const groups = useMemo(() => {
    const map = new Map<string, HistoryRecord[]>()
    for (const it of items) {
      const key = dayBucket(it.updatedAt)
      const arr = map.get(key) || []
      arr.push(it)
      map.set(key, arr)
    }
    return [...map.entries()]
  }, [items])

  const onClear = async () => {
    if (!confirming) {
      setConfirming(true)
      window.setTimeout(() => setConfirming(false), 3000)
      return
    }
    await clearHistory()
    await refresh()
    setConfirming(false)
    toast('阅读记录已清空（缓存正文保留）')
  }

  return (
    <div className="page">
      <AppBar
        title="阅读记录"
        subtitle={items.length ? `${items.length} 节` : undefined}
        right={
          items.length ? (
            <button
              className="icon-btn"
              onClick={onClear}
              aria-label="清空"
              style={{ color: confirming ? 'var(--danger)' : 'var(--text-2)', fontSize: 12, width: 'auto', padding: '0 12px' }}
            >
              {confirming ? '确认清空' : '清空'}
            </button>
          ) : undefined
        }
      />

      {!loaded ? null : items.length === 0 ? (
        <EmptyState icon={<IconClock />} title="还没有阅读记录" hint="打开任意章节，这里会自动记录位置与进度" />
      ) : (
        <div style={{ padding: '4px 16px 0' }}>
          {groups.map(([label, list]) => (
            <div key={label}>
              <div className="section-title" style={{ padding: '18px 0 8px' }}>
                <b style={{ fontSize: 13, color: 'var(--text-3)', fontWeight: 600 }}>{label}</b>
              </div>
              <div className="list">
                {list.map((h) => (
                  <div key={h.path} className="row" style={{ paddingRight: 8 }}>
                    <button
                      style={{ flex: 1, minWidth: 0, textAlign: 'left' }}
                      onClick={() => navigate(`/read?p=${encodeURIComponent(pathToRoute(h.path))}`)}
                    >
                      <div className="row-title">{h.title}</div>
                      <div className="row-desc">
                        {h.bookName} · 已读 {h.readPercent}% · {formatRelative(h.updatedAt)}
                      </div>
                    </button>
                    <button
                      className="icon-btn"
                      style={{ color: 'var(--text-3)', width: 36, height: 36 }}
                      aria-label="删除这条记录"
                      onClick={async () => {
                        await deleteHistory(h.path)
                        await refresh()
                      }}
                    >
                      <IconTrash width={18} height={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 11.5, margin: '20px 0' }}>
            阅读记录与阅读进度仅保存在本机
          </p>
        </div>
      )}
    </div>
  )
}
