import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>

const base = (props: P) => ({
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...props,
})

export const IconBack = (p: P) => (
  <svg {...base(p)}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
)

export const IconShelf = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 5.5A1.5 1.5 0 015.5 4H9v16H5.5A1.5 1.5 0 014 18.5z" />
    <path d="M11 4h3.5A1.5 1.5 0 0116 5.5v13a1.5 1.5 0 01-1.5 1.5H11z" />
    <path d="M18 5.2l2.3.6a1 1 0 01.7 1.2l-2.6 9.6" />
  </svg>
)

export const IconStar = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z" />
  </svg>
)

export const IconStarFill = (p: P) => (
  <svg {...base({ ...p, fill: 'currentColor', strokeWidth: 1.2 })}>
    <path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.8l5.9-.9z" />
  </svg>
)

export const IconClock = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 7.4V12l3 1.8" />
  </svg>
)

export const IconUser = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8.2" r="3.8" />
    <path d="M4.8 20c.7-3.6 3.7-5.6 7.2-5.6s6.5 2 7.2 5.6" />
  </svg>
)

export const IconSearch = (p: P) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6.6" />
    <path d="M16 16l4 4" />
  </svg>
)

export const IconList = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  </svg>
)

export const IconChevron = (p: P) => (
  <svg {...base(p)}>
    <path d="M9 6l6 6-6 6" />
  </svg>
)

export const IconDownload = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v10.5M8 11l4 4 4-4" />
    <path d="M4.5 17.5V19a1 1 0 001 1h13a1 1 0 001-1v-1.5" />
  </svg>
)

export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 12.5l5 5 10-11" />
  </svg>
)

export const IconType = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 6h10M9 6v13M5 19h8" />
    <path d="M14.5 11H20M17.2 11v8M15 19h4.4" />
  </svg>
)

export const IconWifiOff = (p: P) => (
  <svg {...base(p)}>
    <path d="M3 4l18 18" />
    <path d="M7 12.5a8 8 0 018.5-1.4" />
    <path d="M4.5 9a13 13 0 015-2.8" />
    <path d="M9.5 16a4 4 0 014.7-.4" />
    <circle cx="12" cy="19.4" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)

export const IconTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0110.7 4h2.6a1.2 1.2 0 011.2 1.2V7" />
    <path d="M6.5 7l.8 12.1A1.4 1.4 0 008.7 20.5h6.6a1.4 1.4 0 001.4-1.4L17.5 7" />
  </svg>
)

export const IconArrowRight = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12h13M13 6.5l5.5 5.5L13 17.5" />
  </svg>
)

export const IconArrowLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M19 12H6M11 6.5L5.5 12 11 17.5" />
  </svg>
)

export const IconBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 4.8A1.8 1.8 0 016.8 3H19v15.5H6.8A1.8 1.8 0 005 20.3z" />
    <path d="M5 18.6A1.8 1.8 0 016.8 17H19" />
  </svg>
)

export const IconShare = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 15.5V4M8.5 7.5L12 4l3.5 3.5" />
    <path d="M5.5 13v6.2a1 1 0 001 1h11a1 1 0 001-1V13" />
  </svg>
)

export const IconInfo = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 11v5.2M12 7.8h.01" />
  </svg>
)

export const IconSun = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
  </svg>
)
