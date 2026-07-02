import type { Place } from '@/lib/api'

interface NominatimItem {
  display_name: string
  lat: string
  lon: string
}

function viewbox(bbox?: number[]) {
  if (!bbox || bbox.length < 4) return '28.50,50.32,28.80,50.18'
  const [minLng, minLat, maxLng, maxLat] = bbox
  return `${minLng},${maxLat},${maxLng},${minLat}`
}

export async function geocode(query: string, bbox?: number[]): Promise<Place[]> {
  if (query.trim().length < 3) return []
  const url =
    'https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=uk' +
    `&bounded=1&viewbox=${viewbox(bbox)}&q=${encodeURIComponent(query)}`
  try {
    const res = await fetch(url)
    if (!res.ok) return []
    const data: NominatimItem[] = await res.json()
    return data.map((d) => ({
      name: d.display_name.split(',').slice(0, 2).join(', '),
      lat: parseFloat(d.lat),
      lng: parseFloat(d.lon),
    }))
  } catch {
    return []
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const url =
    'https://nominatim.openstreetmap.org/reverse?format=json&accept-language=uk' +
    `&lat=${lat}&lon=${lng}`
  try {
    const res = await fetch(url)
    const d: NominatimItem = await res.json()
    return d.display_name ? d.display_name.split(',').slice(0, 2).join(', ') : 'Point on map'
  } catch {
    return 'Point on map'
  }
}
