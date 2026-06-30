import json
from functools import lru_cache
from pathlib import Path

FIXTURES = Path(__file__).parent / "fixtures"


def _load(name: str):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


@lru_cache
def cities():
    return _load("cities.json")


@lru_cache
def routes():
    return _load("zhytomyr_routes.json")


@lru_cache
def route_details():
    return _load("zhytomyr_route_details.json")


@lru_cache
def stops():
    return _load("zhytomyr_stops.json")


@lru_cache
def vehicles():
    return _load("zhytomyr_vehicles.json")


@lru_cache
def sample_journey():
    return _load("sample_journey.json")


@lru_cache
def intercity_journey():
    return _load("intercity_journey.json")


@lru_cache
def departures():
    return _load("departures.json")


@lru_cache
def uz():
    return _load("uz.json")
