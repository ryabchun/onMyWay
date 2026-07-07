"""Simulates live vehicle positions for the MVP.

No external GPS provider is used in the MVP. Virtual vehicles move along
Zhytomyr route shapes from the route-network fixture at plausible speeds,
bouncing back and forth at route ends.
"""

from __future__ import annotations

import asyncio
import math
import random
from dataclasses import dataclass, field
from datetime import datetime, timezone

from . import data

EARTH_R_M = 6_371_000
TICK_SECONDS = 2.0
VEHICLES_PER_ROUTE = (3, 6)  # min, max spawned per route shape


def _haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1 = a
    lat2, lng2 = b
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    x = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * EARTH_R_M * math.asin(math.sqrt(x))


def _bearing(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1 = math.radians(a[0]), math.radians(a[1])
    lat2, lng2 = math.radians(b[0]), math.radians(b[1])
    dlng = lng2 - lng1
    y = math.sin(dlng) * math.cos(lat2)
    x = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(dlng)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


@dataclass
class _Shape:
    points: list[tuple[float, float]]
    cum: list[float]
    length: float


@dataclass
class _Vehicle:
    vehicle_id: str
    route_id: str
    route_short_name: str
    gov_number: str
    shape: _Shape
    pos_m: float
    direction: int  # +1 or -1
    speed_kmh: float
    lat: float = 0.0
    lng: float = 0.0
    bearing: float = 0.0

    def place(self) -> None:
        self.lat, self.lng, self.bearing = _point_at(self.shape, self.pos_m)


def _build_shape(points: list[dict]) -> _Shape | None:
    pts = [(p["lat"], p["lng"]) for p in points]
    if len(pts) < 2:
        return None
    cum = [0.0]
    for i in range(1, len(pts)):
        cum.append(cum[-1] + _haversine_m(pts[i - 1], pts[i]))
    return _Shape(points=pts, cum=cum, length=cum[-1])


def _point_at(shape: _Shape, pos_m: float) -> tuple[float, float, float]:
    pos_m = max(0.0, min(pos_m, shape.length))
    # find segment via linear scan (route shapes are short enough for MVP)
    for i in range(1, len(shape.cum)):
        if shape.cum[i] >= pos_m:
            seg_start = shape.cum[i - 1]
            seg_len = shape.cum[i] - seg_start or 1.0
            t = (pos_m - seg_start) / seg_len
            a, b = shape.points[i - 1], shape.points[i]
            lat = a[0] + (b[0] - a[0]) * t
            lng = a[1] + (b[1] - a[1]) * t
            return lat, lng, _bearing(a, b)
    last = shape.points[-1]
    return last[0], last[1], 0.0


class TransportSimulator:
    """Owns the simulated fleet and advances it on a background tick."""

    def __init__(self) -> None:
        self._vehicles: dict[str, _Vehicle] = {}
        self._lock = asyncio.Lock()
        self._task: asyncio.Task | None = None
        self._started_at = datetime.now(timezone.utc)

    def _spawn_fleet(self) -> None:
        rng = random.Random(42)
        seed_pool = data.vehicles_seed()["vehicles"]
        gov_numbers = [v["govNumber"] for v in seed_pool] or ["AM 0000 AA"]
        next_id = 10_000
        for route in data.routes():
            detail = data.route_details().get(route["id"])
            if not detail:
                continue
            shape = _build_shape(detail.get("shape", []))
            if shape is None or shape.length < 200:
                continue
            count = rng.randint(*VEHICLES_PER_ROUTE)
            for _ in range(count):
                veh_id = str(next_id)
                next_id += 1
                v = _Vehicle(
                    vehicle_id=veh_id,
                    route_id=route["id"],
                    route_short_name=route["shortName"],
                    gov_number=rng.choice(gov_numbers),
                    shape=shape,
                    pos_m=rng.uniform(0, shape.length),
                    direction=rng.choice((-1, 1)),
                    speed_kmh=rng.uniform(14, 32),
                )
                v.place()
                self._vehicles[veh_id] = v

    def _tick(self, dt: float) -> None:
        for v in self._vehicles.values():
            distance = v.speed_kmh * 1000 / 3600 * dt
            v.pos_m += v.direction * distance
            if v.pos_m >= v.shape.length:
                v.pos_m = v.shape.length
                v.direction = -1
            elif v.pos_m <= 0:
                v.pos_m = 0
                v.direction = 1
            v.place()

    async def _run(self) -> None:
        while True:
            await asyncio.sleep(TICK_SECONDS)
            async with self._lock:
                self._tick(TICK_SECONDS)

    async def start(self) -> None:
        if self._task is not None:
            return
        self._spawn_fleet()
        self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        if self._task:
            self._task.cancel()
            self._task = None

    async def feed(self, routes: set[str] | None = None) -> dict:
        now = datetime.now(timezone.utc)
        async with self._lock:
            vehicles = [
                {
                    "vehicleId": v.vehicle_id,
                    "routeShortName": v.route_short_name,
                    "lat": round(v.lat, 6),
                    "lng": round(v.lng, 6),
                    "speed": round(v.speed_kmh),
                    "bearing": round(v.bearing),
                    "govNumber": v.gov_number,
                    "timestamp": now.isoformat(),
                }
                for v in self._vehicles.values()
                if routes is None or v.route_short_name in routes
            ]
        return {
            "freshness": {"stale": False, "ageSeconds": 0, "source": "simulated"},
            "vehicles": vehicles,
        }


simulator = TransportSimulator()
