import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useApp } from '@/store/app'
import type { LatLng, Stop, VehiclePosition } from '@/lib/api'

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

function vehiclesGeoJSON(vehicles: VehiclePosition[]) {
  return {
    type: 'FeatureCollection' as const,
    features: vehicles.map((v) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
      properties: { route: v.routeShortName, gov: v.govNumber, speed: Math.round(v.speed) },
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

function stopsGeoJSON(stops: Stop[]) {
  return {
    type: 'FeatureCollection' as const,
    features: stops.map((s) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] },
      properties: { id: s.id, name: s.name },
    })),
  }
}

export function MapView({
  vehicles,
  route = [],
  stops = [],
  center,
  onVehicle,
  onStop,
}: {
  vehicles: VehiclePosition[]
  route?: LatLng[]
  stops?: Stop[]
  center: [number, number]
  onVehicle?: (vehicle: VehiclePosition) => void
  onStop?: (stop: Stop) => void
}) {
  const { config } = useApp()
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const ready = useRef(false)
  const latest = useRef({ vehicles, route, stops, onVehicle, onStop })
  latest.current = { vehicles, route, stops, onVehicle, onStop }

  useEffect(() => {
    if (!container.current || map.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: rasterStyle(config.map.tileUrl, config.map.tileSize, config.map.attribution),
      center,
      zoom: 12,
    })
    m.on('load', () => {
      m.addSource('route', { type: 'geojson', data: lineGeoJSON(latest.current.route) })
      m.addLayer({
        id: 'route',
        type: 'line',
        source: 'route',
        paint: { 'line-color': '#D9348A', 'line-width': 4 },
      })
      m.addSource('vehicles', { type: 'geojson', data: vehiclesGeoJSON(latest.current.vehicles) })
      m.addSource('stops', { type: 'geojson', data: stopsGeoJSON(latest.current.stops) })
      m.addLayer({
        id: 'vehicles',
        type: 'circle',
        source: 'vehicles',
        paint: {
          'circle-radius': 5,
          'circle-color': '#FF7429',
          'circle-stroke-width': 1,
          'circle-stroke-color': '#ffffff',
        },
      })
      m.addLayer({
        id: 'stops',
        type: 'circle',
        source: 'stops',
        paint: {
          'circle-radius': 3,
          'circle-color': '#ffffff',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#1B1238',
        },
      })
      ready.current = true
    })

    const popup = new maplibregl.Popup({ closeButton: false, offset: 10 })
    m.on('click', 'vehicles', (e) => {
      const f = e.features?.[0]
      if (!f) return
      const p = f.properties as { route: string; gov: string; speed: number }
      const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates
      const match = latest.current.vehicles.find((v) => v.govNumber === p.gov)
      if (match) latest.current.onVehicle?.(match)
      popup
        .setLngLat([lng, lat])
        .setHTML(
          `<div style="font-size:12px"><b>Line ${p.route}</b><br/>${p.gov}<br/>${p.speed} km/h</div>`,
        )
        .addTo(m)
    })
    m.on('click', 'stops', (e) => {
      const f = e.features?.[0]
      if (!f) return
      const p = f.properties as { id: string; name: string }
      const [lng, lat] = (f.geometry as GeoJSON.Point).coordinates
      latest.current.onStop?.({ id: p.id, name: p.name, lat, lng })
    })
    m.on('mouseenter', 'vehicles', () => (m.getCanvas().style.cursor = 'pointer'))
    m.on('mouseleave', 'vehicles', () => (m.getCanvas().style.cursor = ''))
    m.on('mouseenter', 'stops', () => (m.getCanvas().style.cursor = 'pointer'))
    m.on('mouseleave', 'stops', () => (m.getCanvas().style.cursor = ''))

    map.current = m
    return () => {
      m.remove()
      map.current = null
      ready.current = false
    }
  }, [center, config.map.attribution, config.map.tileSize, config.map.tileUrl])

  useEffect(() => {
    if (!map.current || !ready.current) return
    const src = map.current.getSource('vehicles') as maplibregl.GeoJSONSource | undefined
    src?.setData(vehiclesGeoJSON(vehicles))
  }, [vehicles])

  useEffect(() => {
    if (!map.current || !ready.current) return
    const src = map.current.getSource('stops') as maplibregl.GeoJSONSource | undefined
    src?.setData(stopsGeoJSON(stops))
  }, [stops])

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
