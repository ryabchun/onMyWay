import { useMemo, useState } from 'react'
import type { Stop } from '@/lib/api'

interface Props {
  id?: string
  label: string
  stops: Stop[]
  value: Stop | null
  onPick: (stop: Stop) => void
}

export function StopSearch({ id, label, stops, value, onPick }: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return stops.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 8)
  }, [query, stops])

  return (
    <div className="relative">
      <label className="mb-1 block text-xs text-muted-foreground">{label}</label>
      <input
        id={id}
        className="w-full rounded-md border px-3 py-2 text-sm"
        placeholder="Search stop"
        value={open ? query : (value?.name ?? '')}
        onFocus={() => {
          setOpen(true)
          setQuery('')
        }}
        onChange={(e) => setQuery(e.target.value)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-background shadow">
          {matches.map((s) => (
            <li key={s.id}>
              <button
                className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                onMouseDown={() => {
                  onPick(s)
                  setOpen(false)
                }}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
