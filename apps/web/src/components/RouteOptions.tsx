import { cn } from '@/lib/utils'
import type { RouteMode, TransportType } from '@/lib/api'

const MODES: RouteMode[] = ['fast', 'optimal', 'convenient']
const TYPES: { id: TransportType; label: string }[] = [
  { id: 'tram', label: 'Tram' },
  { id: 'trolleybus', label: 'Trolleybus' },
  { id: 'bus', label: 'Bus' },
  { id: 'train', label: 'Train' },
]

interface Props {
  mode: RouteMode
  onMode: (m: RouteMode) => void
  types: TransportType[]
  onToggleType: (t: TransportType) => void
}

export function RouteOptions({ mode, onMode, types, onToggleType }: Props) {
  return (
    <div className="space-y-2">
      <div className="flex rounded-md border p-0.5">
        {MODES.map((m) => (
          <button
            key={m}
            onClick={() => onMode(m)}
            className={cn(
              'flex-1 rounded px-2 py-1.5 text-xs font-medium capitalize transition-colors',
              mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground',
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => onToggleType(t.id)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs',
              types.includes(t.id)
                ? 'border-primary bg-primary/10 text-primary'
                : 'text-muted-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  )
}
