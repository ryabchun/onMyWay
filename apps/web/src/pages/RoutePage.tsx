import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownUp } from 'lucide-react'
import { StopSearch } from '@/components/StopSearch'
import { getStops, planJourney, type Stop } from '@/lib/api'
import { useJourney } from '@/store/journey'

const CITY = 'zhytomyr'

export default function RoutePage() {
  const [stops, setStops] = useState<Stop[]>([])
  const [from, setFrom] = useState<Stop | null>(null)
  const [to, setTo] = useState<Stop | null>(null)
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

  const find = async () => {
    if (!from || !to) return
    setLoading(true)
    try {
      const results = await planJourney(CITY, from, to)
      setResults(results)
      navigate('/results')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-3 p-4">
      <h1 className="text-lg font-semibold">Where to?</h1>
      <StopSearch id="from" label="From" stops={stops} value={from} onPick={setFrom} />
      <div className="flex justify-center">
        <button onClick={swap} className="rounded-full border p-1 text-muted-foreground">
          <ArrowDownUp size={16} />
        </button>
      </div>
      <StopSearch id="to" label="To" stops={stops} value={to} onPick={setTo} />
      <button
        id="find"
        onClick={find}
        disabled={!from || !to || loading}
        className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
      >
        {loading ? 'Finding...' : 'Find route'}
      </button>
    </div>
  )
}
