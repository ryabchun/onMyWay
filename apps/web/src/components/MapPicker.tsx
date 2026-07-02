import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Button } from '@/components/ui/button'
import { reverseGeocode } from '@/lib/geo'
import { useApp } from '@/store/app'
import type { Place } from '@/lib/api'

function rasterStyle(
  tileUrl: string,
  tileSize: number,
  attribution: string,
): maplibregl.StyleSpecification {
  return {
    version: 8,
    sources: {
      map: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize,
        attribution,
      },
    },
    layers: [{ id: 'map', type: 'raster', source: 'map' }],
  }
}

export function MapPicker({
  onPick,
  onClose,
  center,
}: {
  onPick: (p: Place) => void
  onClose: () => void
  center: [number, number]
}) {
  const { config } = useApp()
  const container = useRef<HTMLDivElement>(null)
  const marker = useRef<maplibregl.Marker | null>(null)
  const point = useRef<{ lat: number; lng: number } | null>(null)
  const [picked, setPicked] = useState(false)

  useEffect(() => {
    if (!container.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: rasterStyle(config.map.tileUrl, config.map.tileSize, config.map.attribution),
      center,
      zoom: 13,
    })
    m.on('click', (e) => {
      point.current = { lat: e.lngLat.lat, lng: e.lngLat.lng }
      if (!marker.current) marker.current = new maplibregl.Marker({ color: '#FF7429' })
      marker.current.setLngLat(e.lngLat).addTo(m)
      setPicked(true)
    })
    return () => m.remove()
  }, [center, config.map.attribution, config.map.tileSize, config.map.tileUrl])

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
