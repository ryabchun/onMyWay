from __future__ import annotations

from typing import Annotated, Optional

from pydantic import BaseModel, Field


class Pass(BaseModel):
    qrPayload: str
    signature: str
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
