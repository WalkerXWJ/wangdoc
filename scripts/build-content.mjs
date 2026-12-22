/**
 * 抓取全站教程正文，落成随包离线资源（构建期执行一次）。
 *
 *   node scripts/build-content.mjs
 *
 * 产物：
 *   public/content/<book>/<chapter>.json   单章正文（含 toc / 上下章）
 *   public/content/img/<hash>.<ext>        正文内图片（本地化）
 *   src/data/offline-index.json            path -> 文件 的映射，供应用启动时查表
 *
 * 说明：站点是 Cloudflare Pages 静态站，章节路径无后缀（.html 会 308 跳转），
 *      正文在 article.content，标题在 h1.title，上下章在 .level-previous-next。
 */
import fs from 'node:fs/promises'
import fssync from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { JSDOM } from 'jsdom'
import createDOMPurify from 'dompurify'

const ROOT = path.resolve(process.cwd())
const CATALOG = path.join(ROOT, 'src/data/catalog.json')
const OUT_DIR = path.join(ROOT, 'public/content')
const IMG_DIR = path.join(OUT_DIR, 'img')
const INDEX_OUT = path.join(ROOT, 'src/data/offline-index.json')

const CONCURRENCY = 6
const TIMEOUT = 30000
const UA =
  'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36 WangDocReaderBuild/1.0'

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

const DOMPurify = createDOMPurify(new JSDOM('').window)

const catalog = JSON.parse(await fs.readFile(CATALOG, 'utf-8'))
const ORIGIN = catalog.origin

/* ---------------- 工具 ---------------- */

const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8)

function normalizePath(href, base) {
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

async function fetchText(url, retry = 3) {
  for (let i = 0; i < retry; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': UA, accept: 'text/html,*/*' },
        signal: AbortSignal.timeout(TIMEOUT),
        redirect: 'follow',
      })
      if (!res.ok) throw new Error(`HTTP_${res.status}`)
      return await res.text()
    } catch (e) {
      if (i === retry - 1) throw e
      await new Promise((r) => setTimeout(r, 600 * (i + 1)))
    }
  }
}

async function fetchBinary(url, retry = 3) {
  for (let i = 0; i < retry; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': UA },
        signal: AbortSignal.timeout(TIMEOUT),
        redirect: 'follow',
      })
      if (!res.ok) throw new Error(`HTTP_${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      return { buf, type: res.headers.get('content-type') || '' }
    } catch (e) {
      if (i === retry - 1) throw e
      await new Promise((r) => setTimeout(r, 600 * (i + 1)))
    }
  }
}

/* ---------------- 解析单章 ---------------- */

function parse(source, pageUrl) {
  // 站点的干净 URL /book/<name>/ 实际对应文件 /book/<name>.html，
  // 因此文内相对链接要按「上一级目录」解析，否则 index.html 会指向自己
  const base = new URL('../', pageUrl).href
  const dom = new JSDOM(source)
  const doc = dom.window.document

  const article = doc.querySelector('article.content, article')
  if (!article) throw new Error('NO_ARTICLE')

  const title = (doc.querySelector('h1.title')?.textContent || doc.title || '未命名章节')
    .replace(/\s*#\s*$/, '')
    .trim()

  const toc = []
  article.querySelectorAll('h1, h2, h3').forEach((h, i) => {
    const text = (h.textContent || '').replace(/\s*#\s*$/, '').trim()
    if (!text) return
    if (!h.getAttribute('id')) h.setAttribute('id', `h-${i}`)
    toc.push({ id: h.getAttribute('id'), title: text, depth: Number(h.tagName.slice(1)) })
  })

  // 站点结构：.level-left 是「上一章」，.level-right 是「下一章」，
  // 首章没有 level-left 的 a、末章没有 level-right 的 a，不能按顺序取 links[0]
  let prevPath, prevTitle, nextPath, nextTitle
  const nav = doc.querySelector('.level-previous-next')
  if (nav) {
    const prevA = nav.querySelector('.level-left a')
    const nextA = nav.querySelector('.level-right a')
    if (prevA) {
      prevPath = normalizePath(prevA.getAttribute('href') || '', base) || undefined
      prevTitle = (prevA.textContent || '').trim()
    }
    if (nextA) {
      nextPath = normalizePath(nextA.getAttribute('href') || '', base) || undefined
      nextTitle = (nextA.textContent || '').trim()
    }
  }

  for (const sel of DROP_SELECTORS) article.querySelectorAll(sel).forEach((el) => el.remove())

  const images = []
  article.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src')
    img.removeAttribute('srcset')
    img.setAttribute('loading', 'lazy')
    if (!src) return
    const abs = new URL(src, base).href
    images.push(abs)
    img.setAttribute('src', abs)
  })

  article.querySelectorAll('a').forEach((a) => {
    const href = a.getAttribute('href')
    if (!href || href.startsWith('#')) return
    a.setAttribute('href', new URL(href, base).href)
    a.setAttribute('rel', 'noopener noreferrer')
  })

  const html = DOMPurify.sanitize(article.innerHTML, {
    ADD_ATTR: ['id', 'target', 'rel', 'loading'],
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick'],
  })

  dom.window.close()
  return { title, html, toc, prevPath, prevTitle, nextPath, nextTitle, images }
}

/* ---------------- 主流程 ---------------- */

const jobs = []
/** 每本书的章节顺序（与站点目录一致），上下章以它为准 */
const orderByBook = new Map()
for (const book of catalog.books) {
  const paths = []
  const walk = (nodes) => {
    for (const n of nodes) {
      if (n.children?.length) walk(n.children)
      else {
        paths.push(n.path)
        jobs.push({ book, node: n })
      }
    }
  }
  walk(book.tree)
  orderByBook.set(book.slug, paths)
}

function neighbors(book, path) {
  const list = orderByBook.get(book.slug) || []
  const i = list.indexOf(path)
  if (i < 0) return {}
  const toTitle = (p) => {
    const find = (nodes) => {
      for (const n of nodes) {
        if (n.path === p) return n.title
        if (n.children?.length) {
          const r = find(n.children)
          if (r) return r
        }
      }
      return undefined
    }
    return find(book.tree)
  }
  return {
    prevPath: i > 0 ? list[i - 1] : undefined,
    prevTitle: i > 0 ? toTitle(list[i - 1]) : undefined,
    nextPath: i < list.length - 1 ? list[i + 1] : undefined,
    nextTitle: i < list.length - 1 ? toTitle(list[i + 1]) : undefined,
  }
}

console.log(`[content] 待抓取 ${jobs.length} 章，并发 ${CONCURRENCY}`)

await fs.rm(OUT_DIR, { recursive: true, force: true })
await fs.mkdir(IMG_DIR, { recursive: true })

const index = {}
const usedNames = new Map()
const imageCache = new Map()
const failures = []
let done = 0
let totalBytes = 0

const pickFileName = (bookSlug, p) => {
  let base = p.replace(ORIGIN, '').split('/').filter(Boolean).pop() || 'index'
  base = base.replace(/[^\w\u4e00-\u9fa5.-]/g, '-')
  const key = `${bookSlug}/${base}`
  const n = (usedNames.get(key) || 0) + 1
  usedNames.set(key, n)
  return n === 1 ? key : `${key}-${n}`
}

const localizeImage = async (url) => {
  if (imageCache.has(url)) return imageCache.get(url)
  const promise = (async () => {
    try {
      const { buf, type } = await fetchBinary(url)
      let ext = path.extname(new URL(url).pathname).toLowerCase()
      if (!ext || ext.length > 6) {
        ext = type.includes('svg')
          ? '.svg'
          : type.includes('png')
            ? '.png'
            : type.includes('webp')
              ? '.webp'
              : type.includes('gif')
                ? '.gif'
                : '.png'
      }
      const name = hash(url) + ext
      await fs.writeFile(path.join(IMG_DIR, name), buf)
      return `content/img/${name}`
    } catch {
      return null
    }
  })()
  imageCache.set(url, promise)
  return promise
}

const worker = async () => {
  while (jobs.length) {
    const job = jobs.shift()
    const { book, node } = job
    const rel = pickFileName(book.slug, node.path)
    try {
      const source = await fetchText(node.path)
      const parsed = parse(source, node.path)

      // 图片本地化
      let html = parsed.html
      for (const url of parsed.images) {
        const local = await localizeImage(url)
        if (local) html = html.split(url).join(local)
      }

      const nb = neighbors(book, node.path)
      const data = {
        path: node.path,
        title: parsed.title || node.title,
        bookSlug: book.slug,
        bookName: book.name,
        html,
        toc: parsed.toc,
        prevPath: nb.prevPath,
        prevTitle: nb.prevTitle,
        nextPath: nb.nextPath,
        nextTitle: nb.nextTitle,
        bytes: Buffer.byteLength(html),
      }

      const abs = path.join(OUT_DIR, `${rel}.json`)
      await fs.mkdir(path.dirname(abs), { recursive: true })
      await fs.writeFile(abs, JSON.stringify(data))
      index[node.path] = `content/${rel}.json`
      totalBytes += data.bytes
      done += 1
      if (done % 20 === 0) console.log(`[content] ${done}/${done + jobs.length}  ${rel}`)
    } catch (e) {
      failures.push({ path: node.path, error: String(e.message || e) })
      console.warn(`[content] 失败 ${node.path} :: ${e.message || e}`)
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker))

await fs.writeFile(INDEX_OUT, JSON.stringify(index, null, 0))
await fs.writeFile(
  path.join(OUT_DIR, 'offline-meta.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      chapters: Object.keys(index).length,
      bytes: totalBytes,
      images: imageCache.size,
    },
    null,
    2,
  ),
)

const imgBytes = fssync
  .readdirSync(IMG_DIR)
  .reduce((s, f) => s + fssync.statSync(path.join(IMG_DIR, f)).size, 0)

console.log(
  `[content] 完成：${Object.keys(index).length} 章，正文 ${(totalBytes / 1048576).toFixed(2)} MB，图片 ${
    imageCache.size
  } 张 ${(imgBytes / 1048576).toFixed(2)} MB，失败 ${failures.length}`,
)
if (failures.length) {
  console.log(JSON.stringify(failures.slice(0, 20), null, 2))
  process.exitCode = 1
}
