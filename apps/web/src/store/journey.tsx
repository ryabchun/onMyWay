import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Itinerary } from '@/lib/api'

interface JourneyState {
  results: Itinerary[]
  selected: Itinerary | null
  setResults: (r: Itinerary[]) => void
  setSelected: (i: Itinerary | null) => void
}

const Ctx = createContext<JourneyState | null>(null)

export function JourneyProvider({ children }: { children: ReactNode }) {
  const [results, setResults] = useState<Itinerary[]>([])
  const [selected, setSelected] = useState<Itinerary | null>(null)
  return (
    <Ctx.Provider value={{ results, selected, setResults, setSelected }}>{children}</Ctx.Provider>
  )
}

export function useJourney() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useJourney must be used within JourneyProvider')
  return ctx
}
