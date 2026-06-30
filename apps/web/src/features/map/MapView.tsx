import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { VehiclePosition } from '@/lib/api'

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

function toGeoJSON(vehicles: VehiclePosition[]) {
  return {
    type: 'FeatureCollection' as const,
    features: vehicles.map((v) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
      properties: { route: v.routeShortName },
    })),
  }
}

export function MapView({ vehicles }: { vehicles: VehiclePosition[] }) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const ready = useRef(false)
  const latest = useRef(vehicles)
  latest.current = vehicles

  useEffect(() => {
    if (!container.current || map.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: OSM_STYLE,
      center: ZHYTOMYR,
      zoom: 12,
    })
    m.on('load', () => {
      m.addSource('vehicles', { type: 'geojson', data: toGeoJSON(latest.current) })
      m.addLayer({
        id: 'vehicles',
        type: 'circle',
        source: 'vehicles',
        paint: {
          'circle-radius': 5,
          'circle-color': '#1e88e5',
          'circle-stroke-width': 1,
          'circle-stroke-color': '#ffffff',
        },
      })
      ready.current = true
    })
    map.current = m
    return () => {
      m.remove()
      map.current = null
      ready.current = false
    }
  }, [])

  useEffect(() => {
    if (!map.current || !ready.current) return
    const src = map.current.getSource('vehicles') as maplibregl.GeoJSONSource | undefined
    src?.setData(toGeoJSON(vehicles))
  }, [vehicles])

  return <div ref={container} className="h-full w-full" />
}
