import { NavLink } from 'react-router-dom'
import { IconClock, IconShelf, IconStar, IconUser } from './Icons'

const TABS = [
  { to: '/', label: '书架', Icon: IconShelf },
  { to: '/favorites', label: '收藏', Icon: IconStar },
  { to: '/history', label: '记录', Icon: IconClock },
  { to: '/mine', label: '我的', Icon: IconUser },
]

export function TabBar() {
  return (
    <nav className="tabbar" aria-label="主导航">
      {TABS.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          replace
          end={to === '/'}
          className={({ isActive }) => `tab${isActive ? ' active' : ''}`}
        >
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
