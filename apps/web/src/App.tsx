import { Route, Routes } from 'react-router-dom'
import { BottomNav } from '@/components/BottomNav'
import MapPage from '@/pages/MapPage'
import RoutePage from '@/pages/RoutePage'
import DeparturesPage from '@/pages/DeparturesPage'
import TicketsPage from '@/pages/TicketsPage'
import MorePage from '@/pages/MorePage'

export default function App() {
  return (
    <div className="flex h-screen flex-col">
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<RoutePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/departures" element={<DeparturesPage />} />
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/more" element={<MorePage />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
