from __future__ import annotations

from typing import Annotated, Optional

from pydantic import BaseModel, Field


class Credentials(BaseModel):
    email: str
    password: str


class AuthToken(BaseModel):
    accessToken: str
    tokenType: str = "bearer"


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


class UserPreferences(BaseModel):
    language: str = "UA"
    cityId: str = "zhytomyr"
    recentPlaces: list["Place"] = Field(default_factory=list)
    favoriteStopIds: list[str] = Field(default_factory=list)
    favoriteRouteIds: list[str] = Field(default_factory=list)
    planner: dict = Field(default_factory=dict)
    appearance: dict = Field(default_factory=lambda: {"darkMode": False})


class UserProfile(BaseModel):
    email: str = "demo@onmyway.ua"
    displayName: str = "Demo user"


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


class JourneyRequest(BaseModel):
    cityId: str
    from_: Annotated[LatLng, Field(alias="from")]
    to: LatLng
    departAt: Optional[str] = None

    model_config = {"populate_by_name": True}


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


class Pass(BaseModel):
    qrPayload: str
    validFrom: str
    validTo: str


class Ticket(BaseModel):
    id: str
    cityId: str
    tariff: str
    price: int  # minor units (kopiykas), e.g. 1400 = 14.00 UAH
    currency: str = "UAH"
    status: str
    purchasedAt: str
    pass_: Annotated[Optional[Pass], Field(alias="pass")] = None

    model_config = {"populate_by_name": True}


class TicketWithPayment(Ticket):
    paymentUrl: str


class TicketProduct(BaseModel):
    id: str
    cityId: str
    name: str
    nameEn: str
    description: str
    descriptionEn: str
    price: int  # minor units (kopiykas), e.g. 1400 = 14.00 UAH
    currency: str = "UAH"
    kind: str
    quantity: int
    validityMinutes: int | None = None
    activationMode: str = "on_purchase"
    concession: bool = False


class ValidationResult(BaseModel):
    valid: bool
    reason: str
    ticketId: Optional[str] = None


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
