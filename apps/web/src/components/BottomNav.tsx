import { NavLink } from 'react-router-dom'
import { Clock, Map, Menu, Navigation, Ticket } from 'lucide-react'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/', label: 'Route', Icon: Navigation },
  { to: '/map', label: 'Map', Icon: Map },
  { to: '/departures', label: 'Departures', Icon: Clock },
  { to: '/tickets', label: 'Tickets', Icon: Ticket },
  { to: '/more', label: 'More', Icon: Menu },
]

export function BottomNav() {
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
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
