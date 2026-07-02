import math
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from .. import data
from ..models import (
    City,
    ClientConfig,
    Departure,
    FeedStatus,
    Itinerary,
    Place,
    Route,
    RouteDetail,
    Stop,
    UserProfile,
    UserPreferences,
    UzTrain,
    VehicleFeed,
)

router = APIRouter()
_preferences = UserPreferences()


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


@router.get("/config/client", response_model=ClientConfig, tags=["system"])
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


@router.get("/me/preferences", response_model=UserPreferences, tags=["auth"])
def get_preferences():
    return _preferences


@router.get("/me/profile", response_model=UserProfile, tags=["auth"])
def get_profile():
    return UserProfile()


@router.put("/me/preferences", response_model=UserPreferences, tags=["auth"])
def put_preferences(prefs: UserPreferences):
    global _preferences
    _preferences = prefs
    return _preferences


@router.get("/cities", response_model=list[City], tags=["cities"])
def list_cities():
    return data.cities()


@router.get("/cities/{city_id}", response_model=City, tags=["cities"])
def get_city(city_id: str):
    return _city(city_id)


@router.get("/cities/{city_id}/routes", response_model=list[Route], tags=["network"])
def list_routes(city_id: str):
    _city(city_id)
    return data.routes() if city_id == "zhytomyr" else []


@router.get("/cities/{city_id}/routes/{route_id}", response_model=RouteDetail, tags=["network"])
def get_route(city_id: str, route_id: str):
    _city(city_id)
    detail = data.route_details().get(route_id)
    if detail is None:
        raise HTTPException(status_code=404, detail="route not found")
    return detail


@router.get("/cities/{city_id}/stops", response_model=list[Stop], tags=["network"])
def list_stops(city_id: str, bbox: str | None = None):
    _city(city_id)
    return data.stops() if city_id == "zhytomyr" else []


@router.get("/cities/{city_id}/places/search", response_model=list[Place], tags=["network"])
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
        _city_center(c)
        for c in data.cities()
        if query and query in c["name"].lower()
    )
    if not places and query:
        center = _city_center(city)
        center.name = q
        center.kind = "address"
        places.append(center)
    return places[:8]


@router.get("/cities/{city_id}/vehicles", response_model=VehicleFeed, tags=["live"])
def list_vehicles(city_id: str, routes: str | None = None):
    _city(city_id)
    feed = data.vehicles()
    if city_id != "zhytomyr":
        return {"freshness": {"stale": True, "ageSeconds": 0, "source": "none"}, "vehicles": []}
    if routes:
        wanted = {r.strip() for r in routes.split(",") if r.strip()}
        vehicles = [v for v in feed["vehicles"] if v["routeShortName"] in wanted]
        return {"freshness": feed["freshness"], "vehicles": vehicles}
    return feed


@router.get("/stops/{stop_id}/departures", response_model=list[Departure], tags=["live"])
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


@router.post("/journeys", response_model=list[Itinerary], tags=["journeys"])
def plan(req: dict):
    # destination in another city surfaces a train leg with a UZ handoff
    to = req.get("to", {})
    if _km(to.get("lat", 0), to.get("lng", 0)) > 30:
        return data.intercity_journey()
    return data.sample_journey()


@router.get("/uz/schedule", response_model=list[UzTrain], tags=["uz"])
def uz_schedule(from_: str = Query(alias="from"), to: str = Query(...), date: str = Query(...)):
    return data.uz()


@router.get("/health", tags=["system"])
def health():
    feed = data.vehicles()
    feeds = [
        FeedStatus(
            cityId="zhytomyr",
            source="dozor",
            online=not feed["freshness"]["stale"],
            lastUpdate=datetime.now(timezone.utc).isoformat(),
            vehicleCount=len(feed["vehicles"]),
        )
    ]
    return {"status": "ok", "feeds": feeds}
