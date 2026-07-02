import { Bus, Circle, TrainFront, TramFront, Waves } from 'lucide-react'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'
import type { PlannerOptions, RouteMode, TransportMode } from '@/lib/api'

const MODES: { id: RouteMode; label: string }[] = [
  { id: 'convenient', label: 'Зручно' },
  { id: 'optimal', label: 'Оптимально' },
  { id: 'fast', label: 'Швидко' },
]
const ICONS: Record<string, typeof Bus> = {
  bus: Bus,
  trolleybus: Waves,
  tram: TramFront,
  train: TrainFront,
  urban_rail: TrainFront,
  metro: Circle,
}

interface Props {
  mode: RouteMode
  onMode: (m: RouteMode) => void
  types: string[]
  modes: TransportMode[]
  plannerOptions: PlannerOptions | null
  onToggleType: (t: string) => void
  avoidChanges?: boolean
  lowFloorOnly?: boolean
  onAvoidChanges?: (value: boolean) => void
  onLowFloorOnly?: (value: boolean) => void
}

export function RouteOptions({
  mode,
  onMode,
  types,
  modes,
  plannerOptions,
  onToggleType,
  avoidChanges,
  lowFloorOnly,
  onAvoidChanges,
  onLowFloorOnly,
}: Props) {
  const modeItems = MODES.filter((item) => plannerOptions?.modes.includes(item.id) ?? true)
  const sortedModes = [...modes].sort((a, b) => a.order - b.order)

  return (
    <div className="space-y-4">
      <SegmentedControl items={modeItems} value={mode} onChange={onMode} />
      <div className="grid grid-cols-2 gap-2">
        {sortedModes.map((transportMode) => {
          const Icon = ICONS[transportMode.icon] ?? Bus
          return (
            <button
              key={transportMode.id}
              onClick={() => onToggleType(transportMode.id)}
              className={cn(
                'flex items-center gap-2 rounded-lg border p-3 text-left text-sm',
                types.includes(transportMode.id)
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'text-muted-foreground',
              )}
            >
              <Icon size={18} />
              {transportMode.label}
            </button>
          )
        })}
      </div>
      <div className="space-y-3">
        {(plannerOptions?.supportsAvoidChanges ?? true) && (
          <label className="flex items-center justify-between text-sm">
            <span>Без пересадок, якщо можливо</span>
            <input
              type="checkbox"
              checked={!!avoidChanges}
              onChange={(e) => onAvoidChanges?.(e.target.checked)}
            />
          </label>
        )}
        {plannerOptions?.supportsLowFloor && (
          <label className="flex items-center justify-between text-sm">
            <span>Тільки низькопідлоговий транспорт</span>
            <input
              type="checkbox"
              checked={!!lowFloorOnly}
              onChange={(e) => onLowFloorOnly?.(e.target.checked)}
            />
          </label>
        )}
      </div>
    </div>
  )
}
