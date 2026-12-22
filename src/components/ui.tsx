import { useEffect, useState, type ReactNode } from 'react'
import { setToastListener } from '../lib/toast'

/* ---------- 顶部栏 ---------- */
export function AppBar({
  title,
  subtitle,
  left,
  right,
}: {
  title: string
  subtitle?: string
  left?: ReactNode
  right?: ReactNode
}) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`appbar${scrolled ? ' scrolled' : ''}`}>
      <div className="appbar-inner">
        {left}
        <h1 className="appbar-title">
          {title}
          {subtitle ? <span className="appbar-sub">{subtitle}</span> : null}
        </h1>
        {right}
      </div>
    </header>
  )
}

/* ---------- 空状态 ---------- */
export function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="empty">
      {icon}
      <p>{title}</p>
      {hint ? <small>{hint}</small> : null}
    </div>
  )
}

/* ---------- 轻提示 ---------- */
export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    let timer: number | undefined
    setToastListener((m) => {
      setMsg(m)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMsg(null), 1800)
    })
    return () => {
      setToastListener(null)
      window.clearTimeout(timer)
    }
  }, [])

  if (!msg) return null
  return <div className="toast">{msg}</div>
}

/* ---------- 底部抽屉壳 ---------- */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <h3>{title}</h3>
        {children}
      </div>
    </>
  )
}
