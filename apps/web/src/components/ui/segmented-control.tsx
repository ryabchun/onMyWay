import { cn } from '@/lib/utils'

interface Item<T extends string> {
  id: T
  label: string
}

interface Props<T extends string> {
  items: Item<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  className,
}: Props<T>) {
  return (
    <div className={cn('flex rounded-lg bg-muted p-1', className)}>
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onChange(item.id)}
          className={cn(
            'min-w-0 flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            value === item.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
