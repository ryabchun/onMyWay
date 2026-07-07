from __future__ import annotations

from pydantic import BaseModel, Field

from .transit_models import Place


class Credentials(BaseModel):
    email: str
    password: str


class AuthToken(BaseModel):
    accessToken: str
    tokenType: str = "bearer"


class UserPreferences(BaseModel):
    language: str = "UA"
    cityId: str = "zhytomyr"
    recentPlaces: list[Place] = Field(default_factory=list)
    favoriteStopIds: list[str] = Field(default_factory=list)
    favoriteRouteIds: list[str] = Field(default_factory=list)
    planner: dict = Field(default_factory=dict)
    appearance: dict = Field(default_factory=lambda: {"darkMode": False})


class UserProfile(BaseModel):
    email: str = "demo@onmyway.ua"
    displayName: str = "Demo user"
