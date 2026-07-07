import json
import math
from functools import lru_cache
from pathlib import Path

from . import naming

FIXTURES = Path(__file__).parent / "fixtures"

# Stops in the source fixture are scoped per route. The same physical stop can
# appear once per serving route, sometimes with a UA/RU name variant. Merge
# nearby instances into one display/search stop while keeping opposite-side
# stops separate.
STOP_DEDUP_RADIUS_M = 20


def _load(name: str):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def _haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1 = a
    lat2, lng2 = b
    r = 6_371_000
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    x = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(x))


def _dedupe_stops(instances: list[dict]) -> list[dict]:
    cell = STOP_DEDUP_RADIUS_M / 111_000  # rough degrees-per-meter grid bucket
    buckets: dict[tuple[int, int], list[int]] = {}
    canonical: list[dict] = []
    for s in instances:
        cx, cy = int(s["lat"] / cell), int(s["lng"] / cell)
        match = None
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for idx in buckets.get((cx + dx, cy + dy), []):
                    c = canonical[idx]
                    if _haversine_m((c["lat"], c["lng"]), (s["lat"], s["lng"])) <= STOP_DEDUP_RADIUS_M:
                        match = idx
                        break
                if match is not None:
                    break
            if match is not None:
                break
        if match is None:
            canonical.append(dict(s))
            buckets.setdefault((cx, cy), []).append(len(canonical) - 1)
    return canonical


@lru_cache
def cities():
    return _load("cities.json")


@lru_cache
def routes():
    return _load("zhytomyr_routes.json")


@lru_cache
def route_details():
    raw = _load("zhytomyr_route_details.json")
    translated = {}
    for route_id, detail in raw.items():
        d = dict(detail)
        d["stops"] = [{**s, "name": naming.to_ukrainian(s["name"])} for s in detail["stops"]]
        translated[route_id] = d
    return translated


@lru_cache
def stops():
    raw = [{**s, "name": naming.to_ukrainian(s["name"])} for s in _load("zhytomyr_stops.json")]
    return _dedupe_stops(raw)


@lru_cache
def vehicles_seed():
    return _load("zhytomyr_vehicles.json")


def _translate_stop_names(value):
    """Recursively translate any `name` field belonging to a stop-shaped
    object (has lat/lng siblings) inside nested itinerary fixtures."""
    if isinstance(value, dict):
        out = {k: _translate_stop_names(v) for k, v in value.items()}
        if "name" in out and "lat" in out and "lng" in out:
            out["name"] = naming.to_ukrainian(out["name"])
        return out
    if isinstance(value, list):
        return [_translate_stop_names(v) for v in value]
    return value


@lru_cache
def sample_journey():
    return _translate_stop_names(_load("sample_journey.json"))


@lru_cache
def intercity_journey():
    return _translate_stop_names(_load("intercity_journey.json"))


@lru_cache
def departures():
    return _load("departures.json")


@lru_cache
def uz():
    return _load("uz.json")
