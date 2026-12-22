import DOMPurify from 'dompurify'
import catalogJson from '../data/catalog.json'
import type { TocItem } from './db'

export interface ChapterNode {
  id: string
  title: string
  path: string
  children?: ChapterNode[]
}

export interface Book {
  slug: string
  name: string
  color: string
  intro: string
  homepage: string
  tree: ChapterNode[]
  chapterCount: number
}

export const ORIGIN = catalogJson.origin
export const LICENSE = catalogJson.license
export const BOOKS = catalogJson.books as Book[]

/** 把树拍扁成线性章节列表，用于上一章/下一章与进度计算 */
export interface FlatChapter {
  path: string
  title: string
  bookSlug: string
  bookName: string
  index: number
}

const flatCache = new Map<string, FlatChapter[]>()

export function flatChapters(book: Book): FlatChapter[] {
  const cached = flatCache.get(book.slug)
  if (cached) return cached
  const out: FlatChapter[] = []
  const walk = (nodes: ChapterNode[]) => {
    for (const n of nodes) {
      if (!n.children?.length) {
        out.push({
          path: n.path,
          title: n.title,
          bookSlug: book.slug,
          bookName: book.name,
          index: out.length,
        })
      } else {
        walk(n.children)
      }
    }
  }
  walk(book.tree)
  flatCache.set(book.slug, out)
  return out
}

export function findBookBySlug(slug: string | undefined) {
  return BOOKS.find((b) => b.slug === slug)
}

export function findBookByPath(path: string) {
  return BOOKS.find((b) => path === b.homepage || path.startsWith(`${ORIGIN}/${b.slug}/`))
}

export function normalizePath(href: string, base = `${ORIGIN}/`): string | null {
  try {
    const url = new URL(href, base)
    if (url.origin !== ORIGIN) return null
    let p = url.pathname
    if (p.endsWith('/index.html')) p = p.slice(0, -'index.html'.length)
    else if (p.endsWith('.html')) p = p.slice(0, -'.html'.length)
    if (!p.endsWith('/')) p += '/'
    return ORIGIN + p
  } catch {
    return null
  }
}

export function bookProgress(book: Book, readPaths: Set<string>, doneRatio: Map<string, number>) {
  const list = flatChapters(book)
  const zipped = list.filter((c) => readPaths.has(c.path)).length
  let sum = 0
  for (const c of list) sum += Math.min(100, doneRatio.get(c.path) ?? 0) / 100
  return {
    read: zipped,
    total: list.length,
    percent: list.length ? Math.round((sum / list.length) * 100) : 0,
  }
}

export interface ParsedChapter {
  title: string
  html: string
  toc: TocItem[]
  prevPath?: string
  prevTitle?: string
  nextPath?: string
  nextTitle?: string
}

const DROP_SELECTORS = [
  'script',
  'style',
  'iframe',
  '.page-meta',
  '.markdownIt-Anchor',
  '.social-share',
  '.page-info',
  'ins.adsbygoogle',
  '.adsbygoogle',
]

/** 从站点 HTML 中抽取“正文 + 章内目录 + 上下章”，并做安全清洗 */
export function parseChapter(source: string, pageUrl: string): ParsedChapter {
  const doc = new DOMParser().parseFromString(source, 'text/html')
  const article = doc.querySelector('article.content, article')
  if (!article) throw new Error('PARSE_FAILED')

  const title = (doc.querySelector('h1.title')?.textContent || doc.title || '未命名章节')
    .replace(/\s*#\s*$/, '')
    .trim()

  // 章内目录：直接取标题层级
  const toc: TocItem[] = []
  article.querySelectorAll('h1, h2, h3').forEach((h, i) => {
    const text = (h.textContent || '').replace(/\s*#\s*$/, '').trim()
    if (!text) return
    h.setAttribute('id', h.getAttribute('id') || `h-${i}`)
    toc.push({
      id: h.getAttribute('id')!,
      title: text,
      depth: Number(h.tagName.slice(1)),
    })
  })

  // 上下章
  let prevPath: string | undefined
  let prevTitle: string | undefined
  let nextPath: string | undefined
  let nextTitle: string | undefined
  // .level-left = 上一章，.level-right = 下一章；首/末章会各缺一个，不能按索引取
  const nav = doc.querySelector('.level-previous-next')
  if (nav) {
    const prevA = nav.querySelector('.level-left a')
    const nextA = nav.querySelector('.level-right a')
    if (prevA) {
      const p = normalizePath(prevA.getAttribute('href') || '', pageUrl)
      if (p) {
        prevPath = p
        prevTitle = (prevA.textContent || '').trim()
      }
    }
    if (nextA) {
      const p = normalizePath(nextA.getAttribute('href') || '', pageUrl)
      if (p) {
        nextPath = p
        nextTitle = (nextA.textContent || '').trim()
      }
    }
  }

  for (const sel of DROP_SELECTORS) article.querySelectorAll(sel).forEach((el) => el.remove())

  // 图片、链接统一转绝对地址，便于离线与站内跳转判断
  article.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src')
    if (src) img.setAttribute('src', new URL(src, pageUrl).href)
    img.setAttribute('loading', 'lazy')
    img.removeAttribute('srcset')
  })
  article.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href')
    if (!href) return
    if (href.startsWith('#')) return
    a.setAttribute('href', new URL(href, pageUrl).href)
    a.setAttribute('rel', 'noopener noreferrer')
  })

  const clean = DOMPurify.sanitize(article.innerHTML, {
    ADD_ATTR: ['id', 'target', 'rel', 'loading'],
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick'],
  })

  return { title, html: clean, toc, prevPath, prevTitle, nextPath, nextTitle }
}

export async function fetchChapterSource(path: string, signal?: AbortSignal) {
  const res = await fetch(path, { signal, credentials: 'omit', mode: 'cors' })
  if (!res.ok) throw new Error(`HTTP_${res.status}`)
  return res.text()
}
