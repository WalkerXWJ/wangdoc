import { openDB, type DBSchema, type IDBPDatabase } from 'idb'

/** 一章正文（离线缓存的最小单元） */
export interface CachedChapter {
  path: string
  title: string
  bookSlug: string
  bookName: string
  html: string
  toc: TocItem[]
  prevPath?: string
  prevTitle?: string
  nextPath?: string
  nextTitle?: string
  fetchedAt: number
  bytes: number
}

export interface TocItem {
  id: string
  title: string
  depth: number
}

/** 阅读记录：一章一条，滚动位置实时更新 */
export interface HistoryRecord {
  path: string
  title: string
  bookSlug: string
  bookName: string
  updatedAt: number
  scrollRatio: number
  readPercent: number
}

export interface FavoriteRecord {
  path: string
  title: string
  bookSlug: string
  bookName: string
  createdAt: number
}

export type KV = { key: string; value: unknown }

interface WangdocDB extends DBSchema {
  chapters: { key: string; value: CachedChapter }
  history: { key: string; value: HistoryRecord; indexes: { 'by-updatedAt': number } }
  favorites: { key: string; value: FavoriteRecord; indexes: { 'by-createdAt': number } }
  kv: { key: string; value: KV }
}

let dbPromise: Promise<IDBPDatabase<WangdocDB>> | null = null

export function db() {
  if (!dbPromise) {
    dbPromise = openDB<WangdocDB>('wangdoc-reader', 1, {
      upgrade(d) {
        d.createObjectStore('chapters', { keyPath: 'path' })
        const h = d.createObjectStore('history', { keyPath: 'path' })
        h.createIndex('by-updatedAt', 'updatedAt')
        const f = d.createObjectStore('favorites', { keyPath: 'path' })
        f.createIndex('by-createdAt', 'createdAt')
        d.createObjectStore('kv', { keyPath: 'key' })
      },
    })
  }
  return dbPromise
}

/* ---------------- 正文缓存 ---------------- */

export async function getCachedChapter(path: string) {
  return (await db()).get('chapters', path)
}

export async function putCachedChapter(ch: CachedChapter) {
  return (await db()).put('chapters', ch)
}

export async function cachedPaths(): Promise<Set<string>> {
  const keys = await (await db()).getAllKeys('chapters')
  return new Set(keys as string[])
}

export async function cachedCountByBook(slug: string) {
  const all = await (await db()).getAll('chapters')
  return all.filter((c) => c.bookSlug === slug).length
}

export async function cacheStats() {
  const all = await (await db()).getAll('chapters')
  return {
    count: all.length,
    bytes: all.reduce((s, c) => s + (c.bytes || 0), 0),
  }
}

export async function clearChapterCache() {
  return (await db()).clear('chapters')
}

/* ---------------- 阅读记录 ---------------- */

export async function listHistory(): Promise<HistoryRecord[]> {
  const all = await (await db()).getAllFromIndex('history', 'by-updatedAt')
  return all.reverse()
}

export async function getHistory(path: string) {
  return (await db()).get('history', path)
}

export async function putHistory(rec: HistoryRecord) {
  return (await db()).put('history', rec)
}

export async function deleteHistory(path: string) {
  return (await db()).delete('history', path)
}

export async function clearHistory() {
  return (await db()).clear('history')
}

/* ---------------- 收藏 ---------------- */

export async function listFavorites(): Promise<FavoriteRecord[]> {
  const all = await (await db()).getAllFromIndex('favorites', 'by-createdAt')
  return all.reverse()
}

export async function isFavorite(path: string) {
  return !!(await (await db()).get('favorites', path))
}

export async function toggleFavorite(rec: FavoriteRecord) {
  const d = await db()
  const exist = await d.get('favorites', rec.path)
  if (exist) {
    await d.delete('favorites', rec.path)
    return false
  }
  await d.put('favorites', rec)
  return true
}

export async function removeFavorite(path: string) {
  return (await db()).delete('favorites', path)
}

/* ---------------- 简单 KV（设置、上次阅读位置） ---------------- */

export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  const row = await (await db()).get('kv', key)
  return row ? (row.value as T) : fallback
}

export async function kvSet(key: string, value: unknown) {
  return (await db()).put('kv', { key, value })
}
