from __future__ import annotations

from typing import Annotated, Optional

from pydantic import BaseModel, Field


class Credentials(BaseModel):
    email: str
    password: str


class AuthToken(BaseModel):
    accessToken: str
    tokenType: str = "bearer"


class City(BaseModel):
    id: str
    name: str
    bbox: list[float]
    hasLive: bool
    hasRouting: bool
    adapter: str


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
    priceUah: int
    status: str
    purchasedAt: str
    pass_: Annotated[Optional[Pass], Field(alias="pass")] = None

    model_config = {"populate_by_name": True}


class TicketWithPayment(Ticket):
    paymentUrl: str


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
