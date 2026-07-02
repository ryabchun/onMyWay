import { NavLink } from 'react-router-dom'
import { Clock, Map, Menu, Navigation, Ticket } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useApp } from '@/store/app'

const tabs = [
  { to: '/', label: 'route' as const, Icon: Navigation },
  { to: '/map', label: 'map' as const, Icon: Map },
  { to: '/departures', label: 'departures' as const, Icon: Clock },
  { to: '/tickets', label: 'tickets' as const, Icon: Ticket },
  { to: '/more', label: 'more' as const, Icon: Menu },
]

export function BottomNav() {
  const { t } = useApp()

  return (
    <nav className="flex border-t bg-background">
      {tabs.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            cn(
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-xs',
              isActive ? 'text-primary' : 'text-muted-foreground',
            )
          }
        >
          <Icon size={20} />
          {t(label)}
        </NavLink>
      ))}
    </nav>
  )
}
