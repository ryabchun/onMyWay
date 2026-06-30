import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { LatLng, VehiclePosition } from '@/lib/api'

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

function vehiclesGeoJSON(vehicles: VehiclePosition[]) {
  return {
    type: 'FeatureCollection' as const,
    features: vehicles.map((v) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
      properties: { route: v.routeShortName },
    })),
  }
}

function lineGeoJSON(line: LatLng[]) {
  return {
    type: 'FeatureCollection' as const,
    features: line.length
      ? [
          {
            type: 'Feature' as const,
            geometry: { type: 'LineString' as const, coordinates: line.map((p) => [p.lng, p.lat]) },
            properties: {},
          },
        ]
      : [],
  }
}

export function MapView({
  vehicles,
  route = [],
}: {
  vehicles: VehiclePosition[]
  route?: LatLng[]
}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const ready = useRef(false)
  const latest = useRef({ vehicles, route })
  latest.current = { vehicles, route }

  useEffect(() => {
    if (!container.current || map.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: OSM_STYLE,
      center: ZHYTOMYR,
      zoom: 12,
    })
    m.on('load', () => {
      m.addSource('route', { type: 'geojson', data: lineGeoJSON(latest.current.route) })
      m.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        paint: { 'line-color': '#1e88e5', 'line-width': 4 },
      })
      m.addSource('vehicles', { type: 'geojson', data: vehiclesGeoJSON(latest.current.vehicles) })
      m.addLayer({
        id: 'vehicles',
        type: 'circle',
        source: 'vehicles',
        paint: {
          'circle-radius': 5,
          'circle-color': '#e53935',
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
    src?.setData(vehiclesGeoJSON(vehicles))
  }, [vehicles])

  useEffect(() => {
    const m = map.current
    if (!m || !ready.current) return
    const src = m.getSource('route') as maplibregl.GeoJSONSource | undefined
    src?.setData(lineGeoJSON(route))
    if (route.length) {
      const bounds = route.reduce(
        (b, p) => b.extend([p.lng, p.lat]),
        new maplibregl.LngLatBounds([route[0].lng, route[0].lat], [route[0].lng, route[0].lat]),
      )
      m.fitBounds(bounds, { padding: 48, duration: 0 })
    }
  }, [route])

  return <div ref={container} className="h-full w-full" />
}
