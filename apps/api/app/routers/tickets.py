import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException

from ..models import (
    AuthToken,
    Credentials,
    Pass,
    Ticket,
    TicketProduct,
    TicketWithPayment,
    ValidationResult,
)

router = APIRouter()

# in-memory store for demo tickets
_tickets: dict[str, dict] = {}
TICKET_PRODUCTS = {
    "zhytomyr": [
        {
            "id": "ztm-bank-single",
            "cityId": "zhytomyr",
            "name": "Разова поїздка",
            "nameEn": "Single ride",
            "description": "Demo QR для однієї поїздки. Реальний тариф залежить від способу оплати.",
            "descriptionEn": "Demo QR for one ride. The real fare depends on payment method.",
            "price": 1400,
            "currency": "UAH",
            "kind": "single_ride",
            "quantity": 1,
            "validityMinutes": None,
            "activationMode": "on_validation",
            "concession": False,
        },
        {
            "id": "ztm-transport-card-single",
            "cityId": "zhytomyr",
            "name": "Транспортна карта",
            "nameEn": "Transport card ride",
            "description": "Demo тариф для поїздки транспортною картою.",
            "descriptionEn": "Demo fare for a ride paid with a transport card.",
            "price": 1200,
            "currency": "UAH",
            "kind": "single_ride",
            "quantity": 1,
            "validityMinutes": None,
            "activationMode": "on_validation",
            "concession": False,
        },
        {
            "id": "ztm-student-single",
            "cityId": "zhytomyr",
            "name": "Учнівський",
            "nameEn": "Student ride",
            "description": "Demo пільгової поїздки. Потребує права на пільгу.",
            "descriptionEn": "Demo concession ride. Requires concession eligibility.",
            "price": 700,
            "currency": "UAH",
            "kind": "concession_ride",
            "quantity": 1,
            "validityMinutes": None,
            "activationMode": "on_validation",
            "concession": True,
        },
    ],
    "lviv": [
        {
            "id": "lviv-single-demo",
            "cityId": "lviv",
            "name": "Разова поїздка",
            "nameEn": "Single ride",
            "description": "Demo тариф Львова для перевірки city-specific каталогу.",
            "descriptionEn": "Lviv demo fare for checking a city-specific catalog.",
            "price": 1500,
            "currency": "UAH",
            "kind": "single_ride",
            "quantity": 1,
            "validityMinutes": None,
            "activationMode": "on_validation",
            "concession": False,
        }
    ],
    "kyiv": [
        {
            "id": "kyiv-single-demo",
            "cityId": "kyiv",
            "name": "Разова поїздка",
            "nameEn": "Single ride",
            "description": "Demo тариф Києва для перевірки city-specific каталогу.",
            "descriptionEn": "Kyiv demo fare for checking a city-specific catalog.",
            "price": 1500,
            "currency": "UAH",
            "kind": "single_ride",
            "quantity": 1,
            "validityMinutes": None,
            "activationMode": "on_validation",
            "concession": False,
        }
    ],
}


def _product_price(city_id: str, product_id: str) -> int:
    products = TICKET_PRODUCTS.get(city_id, TICKET_PRODUCTS["zhytomyr"])
    product = next((item for item in products if item["id"] == product_id), None)
    return product["price"] if product else products[0]["price"]


def _product(city_id: str, product_id: str) -> dict:
    products = TICKET_PRODUCTS.get(city_id, TICKET_PRODUCTS["zhytomyr"])
    return next((item for item in products if item["id"] == product_id), products[0])


def _now():
    return datetime.now(timezone.utc)


@router.post("/auth/register", response_model=AuthToken, status_code=201, tags=["auth"])
def register(_: Credentials):
    return {"accessToken": "demo-token", "tokenType": "bearer"}


@router.post("/auth/login", response_model=AuthToken, tags=["auth"])
def login(_: Credentials):
    return {"accessToken": "demo-token", "tokenType": "bearer"}


@router.get("/tickets", response_model=list[Ticket], tags=["tickets"])
def my_tickets():
    return list(_tickets.values())


@router.get("/cities/{city_id}/ticket-products", response_model=list[TicketProduct], tags=["tickets"])
def ticket_products(city_id: str):
    return TICKET_PRODUCTS.get(city_id, TICKET_PRODUCTS["zhytomyr"])


@router.post("/tickets", response_model=TicketWithPayment, status_code=201, tags=["tickets"])
def buy_ticket(body: dict):
    tid = str(uuid.uuid4())
    city_id = body.get("cityId", "zhytomyr")
    tariff = body.get("tariff", "ztm-bank-single")
    ticket = {
        "id": tid,
        "cityId": city_id,
        "tariff": tariff,
        "price": _product_price(city_id, tariff),
        "currency": _product(city_id, tariff).get("currency", "UAH"),
        "status": "awaiting_payment",
        "purchasedAt": _now().isoformat(),
        "pass": None,
    }
    _tickets[tid] = ticket
    return {**ticket, "paymentUrl": f"https://pay.monobank.ua/sandbox/{tid}"}


@router.get("/tickets/{ticket_id}", response_model=Ticket, tags=["tickets"])
def get_ticket(ticket_id: str):
    ticket = _tickets.get(ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="not found")
    return ticket


@router.post("/payments/monobank/webhook", tags=["tickets"])
def monobank_webhook(body: dict):
    ticket = next((t for t in _tickets.values() if t["id"] == body.get("invoiceId")), None)
    if ticket and body.get("status") == "success":
        start = _now()
        product = _product(ticket["cityId"], ticket["tariff"])
        valid_minutes = product.get("validityMinutes") or 24 * 60
        ticket["status"] = "active"
        ticket["pass"] = Pass(
            qrPayload=f"onmyway:{ticket['id']}",
            validFrom=start.isoformat(),
            validTo=(start + timedelta(minutes=valid_minutes)).isoformat(),
        ).model_dump()
    return {"ok": True}


@router.post("/validate", response_model=ValidationResult, tags=["tickets"])
def validate(body: dict):
    qr = body.get("qr", "")
    tid = qr.split(":", 1)[1] if ":" in qr else ""
    ticket = _tickets.get(tid)
    if ticket is None:
        return {"valid": False, "reason": "not_found", "ticketId": None}
    if ticket["status"] != "active":
        return {"valid": False, "reason": "expired", "ticketId": tid}
    return {"valid": True, "reason": "ok", "ticketId": tid}
