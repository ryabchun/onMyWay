import { useNavigate } from 'react-router-dom'
import { Footprints } from 'lucide-react'
import { useJourney } from '@/store/journey'
import type { Itinerary } from '@/lib/api'

const mins = (s: number) => `${Math.round(s / 60)} min`

function LegBadges({ itinerary }: { itinerary: Itinerary }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {itinerary.legs.map((leg, i) => (
        <span key={i} className="flex items-center rounded-full border px-2 py-0.5 text-xs">
          {leg.mode === 'walk' ? (
            <Footprints size={12} />
          ) : (
            <span className="font-medium">{leg.routeShortName}</span>
          )}
        </span>
      ))}
    </div>
  )
}

export default function ResultsPage() {
  const { results, setSelected } = useJourney()
  const navigate = useNavigate()

  if (results.length === 0) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted-foreground">
        No route yet. Plan one on the Route tab.
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md space-y-2 p-4">
      <h1 className="text-lg font-semibold">Options</h1>
      {results.map((it, i) => (
        <button
          key={i}
          onClick={() => {
            setSelected(it)
            navigate('/trip')
          }}
          className="block w-full rounded-md border p-3 text-left"
        >
          <div className="flex items-baseline justify-between">
            <span className="text-base font-semibold">{mins(it.durationSeconds)}</span>
            <span className="text-xs text-muted-foreground">
              {it.transfers} transfer{it.transfers === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-2">
            <LegBadges itinerary={it} />
          </div>
        </button>
      ))}
    </div>
  )
}
