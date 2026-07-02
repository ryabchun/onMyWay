import { Bus, Circle, TrainFront, TramFront, Waves } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LineBadge({
  label,
  type,
  color,
  className,
}: {
  label: string
  type?: string | null
  color?: string | null
  className?: string
}) {
  const Icon =
    type === 'tram'
      ? TramFront
      : type === 'train' || type === 'urban_rail'
        ? TrainFront
        : type === 'trolleybus'
          ? Waves
          : type === 'metro'
            ? Circle
            : Bus

  return (
    <span
      className={cn(
        'inline-flex h-8 min-w-10 items-center justify-center gap-1 rounded-md px-2 text-sm font-semibold text-white',
        className,
      )}
      style={{ backgroundColor: color || '#1B1238' }}
    >
      <Icon size={14} />
      {label}
    </span>
  )
}
