import { useNavigate } from 'react-router-dom'
import { Footprints, ChevronRight, TrainFront } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { useJourney } from '@/store/journey'
import type { Itinerary } from '@/lib/api'

const mins = (s: number) => `${Math.round(s / 60)} min`
const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

function Legs({ itinerary }: { itinerary: Itinerary }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {itinerary.legs.map((leg, i) => (
        <span
          key={i}
          className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
        >
          {leg.mode === 'walk' ? (
            <Footprints size={12} className="text-muted-foreground" />
          ) : leg.mode === 'train' ? (
            <span className="flex items-center gap-1 text-primary">
              <TrainFront size={12} />
              {leg.trainNumber}
            </span>
          ) : (
            <span className="text-primary">{leg.routeShortName}</span>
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
      <div className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">
        No route yet. Plan one on the Route tab.
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-3 p-4">
        <h1 className="text-xl font-semibold">Options</h1>
        {results.map((it, i) => (
          <Card
            key={i}
            onClick={() => {
              setSelected(it)
              navigate('/trip')
            }}
            className="cursor-pointer p-4 transition-colors hover:bg-accent"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold">{mins(it.durationSeconds)}</div>
                <div className="text-xs text-muted-foreground">
                  {hhmm(it.departAt)} - {hhmm(it.arriveAt)} · {it.transfers} transfer
                  {it.transfers === 1 ? '' : 's'}
                </div>
              </div>
              <ChevronRight size={18} className="text-muted-foreground" />
            </div>
            <div className="mt-3">
              <Legs itinerary={it} />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
