import hashlib
import hmac
import os
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from . import db
from .models import Pass, Ticket, TicketProduct, TicketWithPayment, ValidationResult

PASS_SECRET = os.environ.get("PASS_SIGNING_SECRET", "dev-pass-secret-change-me")

app = FastAPI(title="onMyWay tickets-service", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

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


def _sign(payload: str) -> str:
    return hmac.new(PASS_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()[:32]


@app.on_event("startup")
def _startup():
    db.init_db()


@app.get("/cities/{city_id}/ticket-products", response_model=list[TicketProduct], tags=["tickets"])
def ticket_products(city_id: str):
    return TICKET_PRODUCTS.get(city_id, TICKET_PRODUCTS["zhytomyr"])


@app.get("/tickets", response_model=list[Ticket], tags=["tickets"])
def my_tickets():
    with db.get_conn() as conn:
        return db.list_tickets(conn)


@app.post("/tickets", response_model=TicketWithPayment, status_code=201, tags=["tickets"])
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
    with db.get_conn() as conn:
        db.save_ticket(conn, ticket)
    return {**ticket, "paymentUrl": f"https://pay.monobank.ua/sandbox/{tid}"}


@app.get("/tickets/{ticket_id}", response_model=Ticket, tags=["tickets"])
def get_ticket(ticket_id: str):
    with db.get_conn() as conn:
        ticket = db.get_ticket(conn, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="not found")
    return ticket


@app.post("/payments/monobank/webhook", tags=["tickets"])
def monobank_webhook(body: dict):
    """Simulated Monobank sandbox callback (no real payment provider for MVP)."""
    with db.get_conn() as conn:
        ticket = db.get_ticket(conn, body.get("invoiceId", ""))
        if ticket and body.get("status") == "success":
            start = _now()
            product = _product(ticket["cityId"], ticket["tariff"])
            valid_minutes = product.get("validityMinutes") or 24 * 60
            qr_payload = f"onmyway:{ticket['id']}"
            ticket["status"] = "active"
            ticket["pass"] = Pass(
                qrPayload=qr_payload,
                signature=_sign(qr_payload),
                validFrom=start.isoformat(),
                validTo=(start + timedelta(minutes=valid_minutes)).isoformat(),
            ).model_dump()
            db.save_ticket(conn, ticket)
    return {"ok": True}


@app.post("/validate", response_model=ValidationResult, tags=["tickets"])
def validate(body: dict):
    qr = body.get("qr", "")
    tid = qr.split(":", 1)[1] if ":" in qr else ""
    with db.get_conn() as conn:
        ticket = db.get_ticket(conn, tid)
    if ticket is None:
        return {"valid": False, "reason": "not_found", "ticketId": None}
    if ticket["status"] != "active":
        return {"valid": False, "reason": "expired", "ticketId": tid}
    pass_ = ticket.get("pass") or {}
    if pass_.get("signature") != _sign(pass_.get("qrPayload", "")):
        return {"valid": False, "reason": "bad_signature", "ticketId": tid}
    if pass_.get("validTo") and datetime.fromisoformat(pass_["validTo"]) < _now():
        return {"valid": False, "reason": "expired", "ticketId": tid}
    return {"valid": True, "reason": "ok", "ticketId": tid}


@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "service": "tickets-service"}
