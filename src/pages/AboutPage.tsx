import { useNavigate } from 'react-router-dom'
import { AppBar } from '../components/ui'
import { backTo } from '../lib/utils'
import { IconBack, IconChevron } from '../components/Icons'

const PILLARS = [
  {
    title: '目标',
    body: '提供高质量的、自主版权的、可以自由使用的中文软件文档。',
  },
  {
    title: '自由使用',
    body: '网站所有内容采用知识共享 3.0 许可证（与维基百科相同），可以自由使用（包括商业用途），条件是保持署名“来自网道项目”，并以相同方式共享。知识不同于其他物品，会越用越多——使用这些文档的人越多，它们就越有价值。',
  },
  {
    title: '开放源码',
    body: '所有页面的源码都托管在 GitHub 的 wangdoc 组织下，可以克隆仓库、提交 Issue 或 Pull Request 参与写作与维护。项目遵循《中文技术文档写作规范》。',
  },
]

export function AboutPage() {
  const navigate = useNavigate()

  return (
    <div className="page">
      <AppBar
        title="关于网道"
        left={
          <button className="icon-btn" onClick={() => backTo(navigate, '/mine')} aria-label="返回">
            <IconBack />
          </button>
        }
      />

      <div className="about-hero">
        <img className="about-logo" src="./icons/icon-192.png" alt="网道" />
        <h1>网道 WangDoc.com</h1>
        <p>互联网开发文档计划 · 正在建设中</p>
      </div>

      <div className="quote">
        “复杂的技术，简单的讲解。”
        <span>—— 网道项目的追求</span>
      </div>

      <div className="prose">
        <p>
          网道（WangDoc.com）是一个文档网站，提供互联网开发文档。本站的目标是提供高质量的、自主版权的、可以自由使用的中文软件文档。
        </p>

        {PILLARS.map((p) => (
          <div key={p.title}>
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </div>
        ))}

        <h3>本应用做了什么</h3>
        <ul>
          <li>把网道的 8 部教程（HTML、JavaScript、ES6、TypeScript、Web API、C 语言、Bash、SSH）整理成适合手机阅读的书架与目录；</li>
          <li>阅读时自动缓存正文，读过的章节断网也能看，也支持整本缓存；</li>
          <li>记录每章的阅读位置与进度，收藏喜欢的章节；</li>
          <li>正文重新排版（字号、行高、四套主题、代码块一键复制），不加载站点广告与统计脚本。</li>
        </ul>

        <h3>联系与反馈</h3>
        <p>
          文档内容问题请反馈给网道项目：contact@wangdoc.com；源码仓库见 GitHub 的 wangdoc 组织。
        </p>

        <h3>免责声明</h3>
        <p style={{ fontSize: 13, color: 'var(--text-2)' }}>
          本应用是非官方的第三方阅读器，与网道项目没有隶属关系，仅提供更便捷的移动端阅读体验。文档内容以
          wangdoc.com 官方发布为准，如遇内容更新或错误，请以站点为准。
        </p>
      </div>

      <div className="container">
        <div className="list">
          <button className="row" style={{ width: '100%' }} onClick={() => navigate('/license')}>
            <div className="row-main">
              <div className="row-title">查看开放协议与署名要求</div>
              <div className="row-desc">CC BY-SA 3.0</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </button>
          <a className="row" href="https://wangdoc.com/" target="_blank" rel="noreferrer">
            <div className="row-main">
              <div className="row-title">访问网道官网</div>
              <div className="row-desc">wangdoc.com</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </a>
          <a className="row" href="https://github.com/wangdoc" target="_blank" rel="noreferrer">
            <div className="row-main">
              <div className="row-title">GitHub 源码组织</div>
              <div className="row-desc">github.com/wangdoc</div>
            </div>
            <span className="row-chevron">
              <IconChevron />
            </span>
          </a>
        </div>
      </div>

      <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: 11, margin: '22px 16px 8px' }}>
        内容版权归网道项目所有
      </p>
    </div>
  )
}
