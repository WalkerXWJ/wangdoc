import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AppBar, EmptyState } from '../components/ui'
import { IconStar, IconTrash } from '../components/Icons'
import { listFavorites, removeFavorite, type FavoriteRecord } from '../lib/db'
import { formatRelative, pathToRoute } from '../lib/utils'
import { toast } from '../lib/toast'

export function FavoritesPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<FavoriteRecord[]>([])
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    setItems(await listFavorites())
    setLoaded(true)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const remove = async (path: string, title: string) => {
    await removeFavorite(path)
    await refresh()
    toast(`已取消收藏「${title}」`)
  }

  return (
    <div className="page">
      <AppBar title="收藏" subtitle={items.length ? `${items.length} 条` : undefined} />

      {!loaded ? null : items.length === 0 ? (
        <EmptyState
          icon={<IconStar />}
          title="还没有收藏"
          hint="阅读时点底部的「收藏」，章节会出现在这里，离线也能打开"
        />
      ) : (
        <div style={{ padding: '12px 16px 0' }}>
          <div className="list">
            {items.map((f) => (
              <div key={f.path} className="row" style={{ paddingRight: 8 }}>
                <button
                  style={{ flex: 1, minWidth: 0, textAlign: 'left' }}
                  onClick={() => navigate(`/read?p=${encodeURIComponent(pathToRoute(f.path))}`)}
                >
                  <div className="row-title">{f.title}</div>
                  <div className="row-desc">
                    {f.bookName} · {formatRelative(f.createdAt)}收藏
                  </div>
                </button>
                <button
                  className="icon-btn"
                  style={{ color: 'var(--text-3)', width: 36, height: 36 }}
                  aria-label="取消收藏"
                  onClick={() => remove(f.path, f.title)}
                >
                  <IconTrash width={18} height={18} />
                </button>
              </div>
            ))}
          </div>
          <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 11.5, margin: '18px 0' }}>
            收藏保存在本机，卸载应用或清理数据后会丢失
          </p>
        </div>
      )}
    </div>
  )
}
