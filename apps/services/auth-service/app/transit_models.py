from pydantic import BaseModel


class Place(BaseModel):
    name: str
    lat: float
    lng: float
    kind: str = "address"
