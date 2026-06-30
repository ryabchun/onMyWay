import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException

from ..models import (
    AuthToken,
    Credentials,
    Pass,
    Ticket,
    TicketWithPayment,
    ValidationResult,
)

router = APIRouter()

# in-memory store for the demo wallet
_tickets: dict[str, dict] = {}
TARIFF_PRICE = {"single": 15, "day": 60}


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


@router.post("/tickets", response_model=TicketWithPayment, status_code=201, tags=["tickets"])
def buy_ticket(body: dict):
    tid = str(uuid.uuid4())
    ticket = {
        "id": tid,
        "cityId": body.get("cityId", "zhytomyr"),
        "tariff": body.get("tariff", "single"),
        "priceUah": TARIFF_PRICE.get(body.get("tariff", "single"), 15),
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
        ticket["status"] = "active"
        ticket["pass"] = Pass(
            qrPayload=f"onmyway:{ticket['id']}",
            validFrom=start.isoformat(),
            validTo=(start + timedelta(hours=1)).isoformat(),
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
