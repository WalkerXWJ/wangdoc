import { useNavigate } from 'react-router-dom'
import { AppBar } from '../components/ui'
import { backTo } from '../lib/utils'
import { IconBack } from '../components/Icons'

export function LicensePage() {
  const navigate = useNavigate()

  return (
    <div className="page">
      <AppBar
        title="开放协议"
        subtitle="CC BY-SA 3.0"
        left={
          <button className="icon-btn" onClick={() => backTo(navigate, '/mine')} aria-label="返回">
            <IconBack />
          </button>
        }
      />

      <div className="prose" style={{ paddingTop: 16 }}>
        <p style={{ color: 'var(--text-3)', fontSize: 12.5 }}>
          网道项目的所有内容采用知识共享「署名 - 相同方式共享 3.0」协议（Creative Commons
          Attribution-ShareAlike 3.0，简称 CC BY-SA 3.0），与维基百科相同。本应用与其遵循相同协议。
        </p>

        <h3>你可以自由地</h3>
        <ul>
          <li><b>共享</b> —— 以任何媒介或格式复制、发行本站内容；</li>
          <li><b>演绎</b> —— 修改、转换或以本站内容为基础进行创作，包括商业用途。</li>
        </ul>

        <h3>但你必须遵守</h3>
        <ul>
          <li><b>署名</b> —— 必须标注“来自网道项目（WangDoc.com）”，并附上原文链接，不得暗示作者为你背书；</li>
          <li><b>相同方式共享</b> —— 若你修改、转换或以本站内容为基础创作，必须以相同协议分发你的作品；</li>
          <li><b>不得增加额外限制</b> —— 不得使用法律条款或技术手段限制他人做协议允许的事。</li>
        </ul>

        <h3>本应用的做法</h3>
        <ul>
          <li>每一章正文页底部都标注来源与原文链接；</li>
          <li>应用不插入广告，不加载站点统计脚本，不修改正文内容；</li>
          <li>应用自身的源代码同样以 CC BY-SA 3.0 协议开放，可自由分发与二次开发。</li>
        </ul>

        <h3>免责声明</h3>
        <p>
          本应用是<b>非官方的第三方阅读器，与网道项目没有隶属关系</b>，仅提供更便捷的移动端阅读体验。
        </p>
        <p>
          文档内容以 wangdoc.com 官方发布为准，如遇内容更新或错误，请以站点为准。
        </p>

        <div className="list" style={{ marginTop: 18 }}>
          <a className="row" href="https://creativecommons.org/licenses/by-sa/3.0/deed.zh" target="_blank" rel="noreferrer">
            <div className="row-main">
              <div className="row-title">查看协议全文（中文）</div>
              <div className="row-desc">creativecommons.org/licenses/by-sa/3.0/deed.zh</div>
            </div>
          </a>
          <a className="row" href="https://wangdoc.com/" target="_blank" rel="noreferrer">
            <div className="row-main">
              <div className="row-title">网道项目主页</div>
              <div className="row-desc">wangdoc.com</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  )
}
