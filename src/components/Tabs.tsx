import { Icon } from './Icon'

const TABS = [
  { path: '/', label: 'Bugün', icon: 'today' },
  { path: '/program', label: 'Program', icon: 'program' },
  { path: '/hareketler', label: 'Hareketler', icon: 'moves' },
  { path: '/gecmis', label: 'Geçmiş', icon: 'history' },
  { path: '/profil', label: 'Profil', icon: 'profile' },
] as const

export const Tabs = ({ route }: { route: string }) => (
  <nav className="tabs" aria-label="Ana menü">
    {TABS.map((t) => (
      <a key={t.path} href={`#${t.path}`} aria-current={route === t.path ? 'page' : undefined}>
        <Icon name={t.icon} />
        {t.label}
      </a>
    ))}
  </nav>
)
export const hasTabs = (route: string) => TABS.some((t) => t.path === route)
