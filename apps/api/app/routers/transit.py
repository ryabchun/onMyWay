from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from .. import data
from ..models import (
    City,
    Departure,
    FeedStatus,
    Itinerary,
    JourneyRequest,
    Route,
    RouteDetail,
    Stop,
    UzTrain,
    VehicleFeed,
)

router = APIRouter()


def _city(city_id: str) -> dict:
    city = next((c for c in data.cities() if c["id"] == city_id), None)
    if city is None:
        raise HTTPException(status_code=404, detail="city not found")
    return city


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


@router.post("/journeys", response_model=list[Itinerary], tags=["journeys"])
def plan(_: JourneyRequest):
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
