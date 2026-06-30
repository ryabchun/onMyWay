import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Button } from '@/components/ui/button'
import { reverseGeocode } from '@/lib/geo'
import type { Place } from '@/lib/api'

const ZHYTOMYR: [number, number] = [28.658, 50.255]

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
}

export function MapPicker({
  onPick,
  onClose,
}: {
  onPick: (p: Place) => void
  onClose: () => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const marker = useRef<maplibregl.Marker | null>(null)
  const point = useRef<{ lat: number; lng: number } | null>(null)
  const [picked, setPicked] = useState(false)

  useEffect(() => {
    if (!container.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: OSM_STYLE,
      center: ZHYTOMYR,
      zoom: 13,
    })
    m.on('click', (e) => {
      point.current = { lat: e.lngLat.lat, lng: e.lngLat.lng }
      if (!marker.current) marker.current = new maplibregl.Marker({ color: '#2563eb' })
      marker.current.setLngLat(e.lngLat).addTo(m)
      setPicked(true)
    })
    return () => m.remove()
  }, [])

  const confirm = async () => {
    if (!point.current) return
    const name = await reverseGeocode(point.current.lat, point.current.lng)
    onPick({ name, lat: point.current.lat, lng: point.current.lng })
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b p-3">
        <span className="text-sm font-medium">Tap a point on the map</span>
        <Button variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
      </div>
      <div ref={container} className="flex-1" />
      <div className="border-t p-3">
        <Button className="w-full" disabled={!picked} onClick={confirm}>
          Use this point
        </Button>
      </div>
    </div>
  )
}
