from __future__ import annotations

from typing import Annotated, Optional

from pydantic import BaseModel, Field


class TransportMode(BaseModel):
    id: str
    label: str
    labelEn: str
    icon: str
    order: int
    defaultEnabled: bool = True


class PlannerOptions(BaseModel):
    modes: list[str] = Field(default_factory=lambda: ["convenient", "optimal", "fast"])
    defaultMode: str = "optimal"
    supportsAvoidChanges: bool = True
    supportsLowFloor: bool = False
    supportsPreferredLines: bool = False
    supportsArriveBy: bool = True


class PollingConfig(BaseModel):
    mapSeconds: int = 10
    tripSeconds: int = 10
    departuresSeconds: int = 15


class City(BaseModel):
    id: str
    name: str
    bbox: list[float]
    hasLive: bool
    hasRouting: bool
    adapter: str
    currency: str = "UAH"
    transportModes: list[TransportMode] = Field(default_factory=list)
    plannerOptions: PlannerOptions | None = None
    polling: PollingConfig | None = None


class MapConfig(BaseModel):
    style: str = "raster"
    tileUrl: str
    tileSize: int = 256
    attribution: str = "OpenStreetMap"


class ClientConfig(BaseModel):
    defaultLanguage: str = "UA"
    supportedLanguages: list[str] = Field(default_factory=lambda: ["UA", "EN"])
    map: MapConfig


class Place(BaseModel):
    name: str
    lat: float
    lng: float
    kind: str = "address"


class Route(BaseModel):
    id: str
    shortName: str
    longName: str
    type: str
    color: str


class LatLng(BaseModel):
    lat: float
    lng: float


class Stop(BaseModel):
    id: str
    name: str
    lat: float
    lng: float


class RouteDetail(Route):
    stops: list[Stop]
    shape: list[LatLng]


class Freshness(BaseModel):
    stale: bool
    ageSeconds: int
    source: str


class VehiclePosition(BaseModel):
    vehicleId: str
    routeShortName: str
    lat: float
    lng: float
    speed: float
    bearing: float
    govNumber: str
    timestamp: str


class VehicleFeed(BaseModel):
    freshness: Freshness
    vehicles: list[VehiclePosition]


class Departure(BaseModel):
    routeShortName: str
    headsign: str
    etaSeconds: int
    realtime: bool


class Leg(BaseModel):
    mode: str
    routeShortName: Optional[str] = None
    from_: Annotated[Stop, Field(alias="from")]
    to: Stop
    polyline: list[LatLng]
    durationSeconds: int
    etaSeconds: Optional[int] = None
    trainNumber: Optional[str] = None
    deeplink: Optional[str] = None

    model_config = {"populate_by_name": True}


class Itinerary(BaseModel):
    durationSeconds: int
    transfers: int
    departAt: str
    arriveAt: str
    legs: list[Leg]


class UzTrain(BaseModel):
    trainNumber: str
    from_: Annotated[str, Field(alias="from")]
    to: str
    departAt: str
    arriveAt: str
    deeplink: str

    model_config = {"populate_by_name": True}


class FeedStatus(BaseModel):
    cityId: str
    source: str
    online: bool
    lastUpdate: str
    vehicleCount: int
