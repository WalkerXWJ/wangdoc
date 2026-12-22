import {
  getCachedChapter,
  putCachedChapter,
  type CachedChapter,
} from './db'
import OFFLINE_INDEX from '../data/offline-index.json'
import {
  findBookByPath,
  findBookBySlug,
  flatChapters,
  fetchChapterSource,
  parseChapter,
  type Book,
} from './catalog'

/**
 * 上下章统一以目录顺序为准（与站点菜单一致）。
 * 站点页面上的 .level-previous-next 在首章/末章只有单侧链接，靠它推断容易串章。
 */
function withNeighbors(ch: CachedChapter): CachedChapter {
  const book = findBookBySlug(ch.bookSlug) || findBookByPath(ch.path)
  if (!book) return ch
  const list = flatChapters(book)
  const i = list.findIndex((c) => c.path === ch.path)
  if (i < 0) return ch
  const prev = i > 0 ? list[i - 1] : undefined
  const next = i < list.length - 1 ? list[i + 1] : undefined
  if (ch.prevPath === prev?.path && ch.nextPath === next?.path) return ch
  return {
    ...ch,
    prevPath: prev?.path,
    prevTitle: prev?.title ?? ch.prevTitle,
    nextPath: next?.path,
    nextTitle: next?.title ?? ch.nextTitle,
  }
}

const BUNDLED: Record<string, string> = OFFLINE_INDEX as Record<string, string>
const bundledMemo = new Map<string, CachedChapter | null>()

/** 该章是否已随包发布（装机即可离线读，无需下载） */
export function isBundled(path: string): boolean {
  return Boolean(BUNDLED[path])
}

/** 随包章节总数 */
export const BUNDLED_COUNT = Object.keys(BUNDLED).length

/**
 * 读随包离线资源（APK 内的静态 JSON，不走网络、不占用户缓存）。
 * 这是默认内容来源：安装后断网也能读全站。
 */
export async function readBundledChapter(path: string): Promise<CachedChapter | null> {
  const rel = BUNDLED[path]
  if (!rel) return null
  if (bundledMemo.has(path)) return bundledMemo.get(path)!

  try {
    const url = new URL(rel, document.baseURI).href
    const res = await fetch(url, { cache: 'force-cache' })
    if (!res.ok) throw new Error(`HTTP_${res.status}`)
    const data = (await res.json()) as Omit<CachedChapter, 'fetchedAt' | 'bytes'> & { bytes?: number }
    const ch: CachedChapter = {
      ...data,
      bytes: data.bytes ?? new Blob([data.html]).size,
      fetchedAt: 0,
    }
    const normalized = withNeighbors(ch)
    bundledMemo.set(path, normalized)
    return normalized
  } catch {
    bundledMemo.set(path, null)
    return null
  }
}

/** 读本地缓存（不联网）。命中即立刻渲染：这是秒开与离线阅读的主链路 */
export async function readCachedChapter(path: string): Promise<CachedChapter | null> {
  try {
    return (await getCachedChapter(path)) ?? null
  } catch {
    return null
  }
}

/** 联网抓取 + 解析 + 落库；超时/失败抛错，由调用方决定是否继续用缓存 */
export async function refreshChapter(
  path: string,
  opts: { autoCache?: boolean; timeoutMs?: number; signal?: AbortSignal } = {},
): Promise<CachedChapter> {
  const { autoCache = true, timeoutMs = 12000, signal } = opts

  const ctrl = new AbortController()
  const onAbort = () => ctrl.abort()
  signal?.addEventListener('abort', onAbort)

  // 双保险：AbortController 之外再加一层 Promise 超时，
  // 避免某些 WebView / 原生 HTTP 实现不响应 abort 导致界面一直停在骨架屏
  let timer = 0
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => {
      ctrl.abort()
      reject(new Error('TIMEOUT'))
    }, timeoutMs)
  })

  try {
    const source = await Promise.race([fetchChapterSource(path, ctrl.signal), timeout])
    const parsed = parseChapter(source, path)
    const book = findBookByPath(path)
    const chapter: CachedChapter = {
      path,
      title: parsed.title,
      bookSlug: book?.slug ?? '',
      bookName: book?.name ?? '',
      html: parsed.html,
      toc: parsed.toc,
      prevPath: parsed.prevPath,
      prevTitle: parsed.prevTitle,
      nextPath: parsed.nextPath,
      nextTitle: parsed.nextTitle,
      fetchedAt: Date.now(),
      bytes: new Blob([parsed.html]).size,
    }
    const normalized = withNeighbors(chapter)
    if (autoCache) await putCachedChapter(normalized)
    return normalized
  } finally {
    window.clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

export interface DownloadProgress {
  done: number
  total: number
  current?: string
  failed: number
}

/** 批量下载整本，4 并发，边下边落库，可中途停止 */
export async function downloadBook(
  book: Book,
  onProgress: (p: DownloadProgress) => void,
  shouldStop: () => boolean,
): Promise<DownloadProgress> {
  const list = flatChapters(book).filter((c) => c.path !== book.homepage)
  const state: DownloadProgress = { done: 0, total: list.length, failed: 0 }
  onProgress({ ...state })

  let cursor = 0
  const worker = async () => {
    while (cursor < list.length && !shouldStop()) {
      const item = list[cursor++]
      state.current = item.title
      try {
        const existing = await getCachedChapter(item.path)
        if (!existing) await refreshChapter(item.path, { autoCache: true, timeoutMs: 20000 })
      } catch {
        state.failed += 1
      }
      state.done += 1
      onProgress({ ...state })
    }
  }

  await Promise.all([worker(), worker(), worker(), worker()])
  return state
}
