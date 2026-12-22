/**
 * 网道目录抓取脚本
 * ---------------------------------------------------------------
 * 抓取 wangdoc.com 各教程首页右侧的目录树（nav.panel-menu），
 * 生成 src/data/catalog.json，作为 App 的本地书架与目录数据。
 *
 * 站点内容采用 CC BY-SA 3.0 协议，此处仅抓取“目录结构”，
 * 正文仍在用户阅读时从站点获取并缓存到本地。
 *
 * 用法： npm run catalog
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { parse } from 'node-html-parser'

const BOOKS = [
  { slug: 'html', name: 'HTML 教程', color: '#e34f26' },
  { slug: 'javascript', name: 'JavaScript 教程', color: '#f7df1e' },
  { slug: 'es6', name: 'ES6 标准入门教程', color: '#f0a020' },
  { slug: 'typescript', name: 'TypeScript 教程', color: '#3178c6' },
  { slug: 'webapi', name: 'Web API 教程', color: '#4a90d9' },
  { slug: 'clang', name: 'C 语言教程', color: '#5c6bc0' },
  { slug: 'bash', name: 'Bash 教程', color: '#4eaa25' },
  { slug: 'ssh', name: 'SSH 教程', color: '#7b61ff' },
]

const ORIGIN = 'https://wangdoc.com'

const strip = (s = '') => s.replace(/\s+/g, ' ').trim()

/** 把站内相对地址解析成干净的绝对地址（去掉 .html 后缀，站点会自动 308） */
function normalize(href, base) {
  const url = new URL(href, base)
  if (url.origin !== ORIGIN) return null
  let path = url.pathname
  if (path.endsWith('/index.html')) path = path.slice(0, -'index.html'.length)
  else if (path.endsWith('.html')) path = path.slice(0, -'.html'.length)
  if (!path.endsWith('/')) path += '/'
  return ORIGIN + path
}

function isFolder(li) {
  return li.querySelector('i.fa-folder-o, i.fa-folder') !== null
}

function nodeId(path) {
  return path.replace(ORIGIN, '').replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'root'
}

function walk(ul, base) {
  const out = []
  for (const li of ul.childNodes.filter((n) => n.rawTagName === 'li')) {
    const a = li.childNodes.find((n) => n.rawTagName === 'a')
    if (!a) continue
    const titleEl = a.querySelector('.menu-list-title')
    const title = strip(titleEl ? titleEl.text : a.text).replace(/^#+\s*/, '')
    const path = normalize(a.getAttribute('href') || '', base)
    if (!path || !title) continue
    const childUl = li.querySelector('ul')
    const children = childUl ? walk(childUl, base) : []
    out.push({
      id: nodeId(path),
      title,
      path,
      ...(children.length ? { children } : {}),
    })
  }
  return out
}

function flatten(nodes, acc = []) {
  for (const n of nodes) {
    acc.push(n)
    if (n.children) flatten(n.children, acc)
  }
  return acc
}

async function fetchHtml(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'wangdoc-reader-build/1.0' } })
  if (!res.ok) throw new Error(`${url} -> ${res.status}`)
  return res.text()
}

const books = []
for (const meta of BOOKS) {
  const base = `${ORIGIN}/${meta.slug}/`
  const html = await fetchHtml(base)
  const root = parse(html)
  const title = strip(root.querySelector('h1.title')?.text || meta.name)
  const paragraphs = root
    .querySelectorAll('article.content p')
    .filter((el) => !el.closest('.page-meta'))
  const intro = strip(paragraphs.find((el) => (el.text || '').trim().length > 6)?.text || '')
  const menu = root.querySelector('nav.panel-menu aside.menu ul.menu-list')
  if (!menu) {
    console.warn(`[skip] ${meta.slug} 未找到目录树`)
    continue
  }
  const tree = walk(menu, base)
  // 首页自身作为一个“简介”节点放在最前面
  const chapters = flatten(tree).filter((n) => !n.children)
  books.push({
    ...meta,
    name: title || meta.name,
    intro,
    homepage: base,
    tree: [{ id: `${meta.slug}-index`, title: '本教程简介', path: base }, ...tree],
    chapterCount: chapters.length + 1,
  })
  console.log(`[ok] ${meta.slug}: ${title} / ${chapters.length + 1} 节`)
}

const catalog = {
  generatedAt: new Date().toISOString(),
  origin: ORIGIN,
  license: {
    name: '知识共享 署名-相同方式共享 3.0 协议 (CC BY-SA 3.0)',
    url: 'https://creativecommons.org/licenses/by-sa/3.0/deed.zh',
    attribution: '文档内容来自网道项目（WangDoc.com）',
  },
  books,
}

mkdirSync('src/data', { recursive: true })
writeFileSync('src/data/catalog.json', JSON.stringify(catalog, null, 2))
console.log(`\n写入 src/data/catalog.json：${books.length} 本书，${books.reduce((s, b) => s + b.chapterCount, 0)} 节`)
