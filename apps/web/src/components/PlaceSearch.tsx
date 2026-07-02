import { useEffect, useRef, useState } from 'react'
import { MapPin, Bus, TrainFront } from 'lucide-react'
import { geocode } from '@/lib/geo'
import { searchPlaces, type City, type Place, type Stop } from '@/lib/api'

interface Props {
  id?: string
  label: string
  stops: Stop[]
  cityId: string
  cities: City[]
  value: Place | null
  bbox?: number[]
  placeholder?: string
  onPick: (place: Place) => void
}

interface Option extends Place {
  kind: 'city' | 'stop' | 'address'
}

export function PlaceSearch({
  id,
  label,
  stops,
  cityId,
  cities,
  value,
  bbox,
  placeholder,
  onPick,
}: Props) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<Option[]>([])
  const timer = useRef<number>(0)

  useEffect(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      setOptions([])
      return
    }
    const cityMatches: Option[] = cities
      .filter((c) => c.name.toLowerCase().includes(q))
      .map((c) => ({
        kind: 'city',
        name: c.name,
        lat: (c.bbox[1] + c.bbox[3]) / 2,
        lng: (c.bbox[0] + c.bbox[2]) / 2,
      }))
    const stopMatches: Option[] = stops
      .filter((s) => s.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((s) => ({ kind: 'stop', name: s.name, lat: s.lat, lng: s.lng }))
    setOptions([...cityMatches, ...stopMatches])

    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      const backendPlaces = await searchPlaces(cityId, query).catch(() => [])
      const places = backendPlaces.length ? backendPlaces : await geocode(query, bbox)
      const addrs: Option[] = places.map((p) => ({
        kind: p.kind === 'city' || p.kind === 'stop' ? p.kind : 'address',
        name: p.name,
        lat: p.lat,
        lng: p.lng,
      }))
      setOptions([...cityMatches, ...stopMatches, ...addrs])
    }, 350)
  }, [bbox, cities, cityId, query, stops])

  const icon = (kind: Option['kind']) => {
    if (kind === 'city') return <TrainFront size={14} className="shrink-0 text-primary" />
    if (kind === 'stop') return <Bus size={14} className="shrink-0 text-primary" />
    return <MapPin size={14} className="shrink-0 text-muted-foreground" />
  }

  return (
    <div className="relative">
      <label className="mb-1 block text-xs font-medium text-muted-foreground">{label}</label>
      <input
        id={id}
        className="w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        placeholder={placeholder ?? 'Stop, address or city'}
        value={open ? query : (value?.name ?? '')}
        onFocus={() => {
          setOpen(true)
          setQuery('')
        }}
        onChange={(e) => setQuery(e.target.value)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && options.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border bg-background shadow-lg">
          {options.map((o, i) => (
            <li key={`${o.kind}-${i}`}>
              <button
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-accent"
                onMouseDown={() => {
                  onPick({ name: o.name, lat: o.lat, lng: o.lng })
                  setOpen(false)
                }}
              >
                {icon(o.kind)}
                <span className="truncate">{o.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
