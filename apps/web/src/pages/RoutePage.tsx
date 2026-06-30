import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownUp, Map as MapIcon } from 'lucide-react'
import { PlaceSearch } from '@/components/PlaceSearch'
import { MapPicker } from '@/components/MapPicker'
import { RouteOptions } from '@/components/RouteOptions'
import { Button } from '@/components/ui/button'
import {
  getStops,
  planJourney,
  type Place,
  type RouteMode,
  type Stop,
  type TransportType,
} from '@/lib/api'
import { useJourney } from '@/store/journey'

const CITY = 'zhytomyr'
const ALL_TYPES: TransportType[] = ['tram', 'trolleybus', 'bus', 'train']

export default function RoutePage() {
  const [stops, setStops] = useState<Stop[]>([])
  const [from, setFrom] = useState<Place | null>(null)
  const [to, setTo] = useState<Place | null>(null)
  const [mode, setMode] = useState<RouteMode>('fast')
  const [types, setTypes] = useState<TransportType[]>(ALL_TYPES)
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [loading, setLoading] = useState(false)
  const { setResults } = useJourney()
  const navigate = useNavigate()

  useEffect(() => {
    getStops(CITY)
      .then(setStops)
      .catch(() => {})
  }, [])

  const swap = () => {
    setFrom(to)
    setTo(from)
  }

  const toggleType = (t: TransportType) =>
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const find = async () => {
    if (!from || !to) return
    setLoading(true)
    try {
      const results = await planJourney(CITY, from, to, { mode, modes: types })
      setResults(results)
      navigate('/results')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative h-full overflow-auto">
      <div className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-xl font-semibold">Where to?</h1>

        <div className="space-y-2">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <PlaceSearch id="from" label="From" stops={stops} value={from} onPick={setFrom} />
            </div>
            <Button variant="outline" size="icon" onClick={() => setPicking('from')}>
              <MapIcon size={16} />
            </Button>
          </div>

          <div className="flex justify-center">
            <Button variant="ghost" size="icon" onClick={swap}>
              <ArrowDownUp size={16} />
            </Button>
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <PlaceSearch id="to" label="To" stops={stops} value={to} onPick={setTo} />
            </div>
            <Button variant="outline" size="icon" onClick={() => setPicking('to')}>
              <MapIcon size={16} />
            </Button>
          </div>
        </div>

        <RouteOptions mode={mode} onMode={setMode} types={types} onToggleType={toggleType} />

        <Button id="find" className="w-full" disabled={!from || !to || loading} onClick={find}>
          {loading ? 'Finding...' : 'Find route'}
        </Button>
      </div>

      {picking && (
        <MapPicker
          onClose={() => setPicking(null)}
          onPick={(p) => {
            if (picking === 'from') setFrom(p)
            else setTo(p)
            setPicking(null)
          }}
        />
      )}
    </div>
  )
}
