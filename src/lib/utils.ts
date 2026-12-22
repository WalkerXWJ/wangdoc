export function formatBytes(bytes: number) {
  if (!bytes) return '0 KB'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function formatRelative(ts: number) {
  const diff = Date.now() - ts
  const min = 60 * 1000
  const hour = 60 * min
  const day = 24 * hour
  if (diff < min) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / min)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 2 * day) return '昨天'
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`
  const d = new Date(ts)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

export function formatDate(ts: number) {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function dayBucket(ts: number) {
  const now = new Date()
  const d = new Date(ts)
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  if (sameDay(now, d)) return '今天'
  const y = new Date(now.getTime() - 86400000)
  if (sameDay(y, d)) return '昨天'
  if (now.getTime() - ts < 7 * 86400000) return '最近 7 天'
  if (now.getFullYear() === d.getFullYear()) return `${d.getMonth() + 1} 月`
  return `${d.getFullYear()} 年`
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

export function pathToRoute(path: string) {
  // https://wangdoc.com/javascript/types/number/ -> javascript/types/number
  return path.replace(/^https?:\/\/[^/]+\//, '').replace(/\/$/, '')
}

export function routeToPath(route: string) {
  return `https://wangdoc.com/${route.replace(/^\/|\/$/g, '')}/`
}


/** 返回上一层：没有历史可退时回到书架，避免误退出应用 */
export function backTo(navigate: (n: number) => void, fallback = '/') {
  if (typeof window !== 'undefined' && window.history.length > 1) navigate(-1)
  else window.location.hash = `#${fallback}`
}
