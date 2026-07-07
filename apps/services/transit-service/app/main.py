import math
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from . import data, router
from .models import (
    City,
    ClientConfig,
    Departure,
    FeedStatus,
    Itinerary,
    Place,
    Route,
    RouteDetail,
    Stop,
    UzTrain,
    VehicleFeed,
)
from .simulator import simulator


@asynccontextmanager
async def lifespan(_: FastAPI):
    router.warm_up()
    await simulator.start()
    yield
    await simulator.stop()


app = FastAPI(title="onMyWay transit-service", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _city(city_id: str) -> dict:
    city = next((c for c in data.cities() if c["id"] == city_id), None)
    if city is None:
        raise HTTPException(status_code=404, detail="city not found")
    return city


def _city_center(city: dict) -> Place:
    min_lng, min_lat, max_lng, max_lat = city["bbox"]
    return Place(
        name=city["name"],
        lat=(min_lat + max_lat) / 2,
        lng=(min_lng + max_lng) / 2,
        kind="city",
    )


@app.get("/config/client", response_model=ClientConfig, tags=["system"])
def client_config():
    return {
        "defaultLanguage": "UA",
        "supportedLanguages": ["UA", "EN"],
        "map": {
            "style": "raster",
            "tileUrl": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            "tileSize": 256,
            "attribution": "OpenStreetMap",
        },
    }


@app.get("/cities", response_model=list[City], tags=["cities"])
def list_cities():
    return data.cities()


@app.get("/cities/{city_id}", response_model=City, tags=["cities"])
def get_city(city_id: str):
    return _city(city_id)


@app.get("/cities/{city_id}/routes", response_model=list[Route], tags=["network"])
def list_routes(city_id: str):
    _city(city_id)
    return data.routes() if city_id == "zhytomyr" else []


@app.get("/cities/{city_id}/routes/{route_id}", response_model=RouteDetail, tags=["network"])
def get_route(city_id: str, route_id: str):
    _city(city_id)
    detail = data.route_details().get(route_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="route not found")
    return detail


@app.get("/cities/{city_id}/stops", response_model=list[Stop], tags=["network"])
def list_stops(city_id: str, bbox: str | None = None):
    _city(city_id)
    return data.stops() if city_id == "zhytomyr" else []


@app.get("/cities/{city_id}/places/search", response_model=list[Place], tags=["network"])
def search_places(city_id: str, q: str = Query("")):
    city = _city(city_id)
    query = q.strip().lower()
    places: list[Place] = []
    if city_id == "zhytomyr" and query:
        places.extend(
            Place(name=s["name"], lat=s["lat"], lng=s["lng"], kind="stop")
            for s in data.stops()
            if query in s["name"].lower()
        )
    places.extend(
        _city_center(c) for c in data.cities() if query and query in c["name"].lower()
    )
    if not places and query:
        center = _city_center(city)
        center.name = q
        center.kind = "address"
        places.append(center)
    return places[:8]


@app.get("/cities/{city_id}/vehicles", response_model=VehicleFeed, tags=["live"])
async def list_vehicles(city_id: str, routes: str | None = None):
    _city(city_id)
    if city_id != "zhytomyr":
        return {"freshness": {"stale": True, "ageSeconds": 0, "source": "none"}, "vehicles": []}
    wanted = {r.strip() for r in routes.split(",") if r.strip()} if routes else None
    return await simulator.feed(wanted)


@app.get("/stops/{stop_id}/departures", response_model=list[Departure], tags=["live"])
def departures(stop_id: str, limit: int = 10):
    return data.departures()[:limit]


ZHYTOMYR = (50.255, 28.658)


def _km(lat: float, lng: float) -> float:
    r = 6371
    dlat = math.radians(lat - ZHYTOMYR[0])
    dlng = math.radians(lng - ZHYTOMYR[1])
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat)) * math.cos(math.radians(ZHYTOMYR[0])) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(a))


@app.post("/journeys", response_model=list[Itinerary], tags=["journeys"])
def plan_journey(req: dict):
    city_id = req.get("cityId", "zhytomyr")
    frm = req.get("from", {})
    to = req.get("to", {})

    # destination in another city surfaces a train leg with a UZ handoff
    if _km(to.get("lat", 0), to.get("lng", 0)) > 30:
        return data.intercity_journey()

    if city_id == "zhytomyr" and "lat" in frm and "lat" in to:
        depart_at = None
        if req.get("departAt"):
            try:
                depart_at = datetime.fromisoformat(req["departAt"])
            except ValueError:
                depart_at = None
        results = router.plan(frm["lat"], frm["lng"], to["lat"], to["lng"], depart_at)
        if results:
            options = req.get("options") or {}
            mode = options.get("mode", "optimal")
            if options.get("avoidChanges") or mode == "convenient":
                results.sort(key=lambda it: (it["transfers"], it["durationSeconds"]))
            elif mode == "fast":
                results.sort(key=lambda it: it["durationSeconds"])
            else:  # optimal: blend duration and transfer count
                results.sort(key=lambda it: it["durationSeconds"] + it["transfers"] * 300)
            return results

    # fixture fallback: routing not available for this city, or the graph
    # couldn't find a path (e.g. points far from any known stop)
    return data.sample_journey()


@app.get("/uz/schedule", response_model=list[UzTrain], tags=["uz"])
def uz_schedule(from_: str = Query(alias="from"), to: str = Query(...), date: str = Query(...)):
    return data.uz()


@app.get("/health", tags=["system"])
async def health():
    feed = await simulator.feed()
    feeds = [
        FeedStatus(
            cityId="zhytomyr",
            source=feed["freshness"]["source"],
            online=not feed["freshness"]["stale"],
            lastUpdate=datetime.now(timezone.utc).isoformat(),
            vehicleCount=len(feed["vehicles"]),
        )
    ]
    return {"status": "ok", "service": "transit-service", "feeds": feeds}
