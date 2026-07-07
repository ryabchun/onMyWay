"""In-house journey router for Zhytomyr.

Builds a graph over every stop *instance* in the route network fixture
and connects same-location stops across different routes with walking
transfer edges. `/journeys` runs Dijkstra from the nearest origin stop to
the nearest destination stop using the request coordinates.
"""

from __future__ import annotations

import heapq
import math
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from . import data

WALK_SPEED_MPS = 1.25  # ~4.5 km/h
TRANSIT_SPEED_MPS = 5.0  # ~18 km/h average incl. stop-and-go traffic
STOP_DWELL_SECONDS = 15
TRANSFER_RADIUS_M = 120
TRANSFER_PENALTY_SECONDS = 60
NEAREST_STOP_MAX_M = 3000  # beyond this, routing degrades to a plain walk


def _haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lng1 = a
    lat2, lng2 = b
    r = 6_371_000
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    x = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(math.sqrt(x))


@dataclass
class _Node:
    id: str
    name: str
    lat: float
    lng: float


@dataclass
class _Edge:
    to: str
    seconds: float
    route_id: str | None  # None = walking/transfer edge
    route_short_name: str | None = None
    mode: str = "walk"


@dataclass
class _Graph:
    nodes: dict[str, _Node] = field(default_factory=dict)
    adjacency: dict[str, list[_Edge]] = field(default_factory=dict)

    def add_node(self, node: _Node) -> None:
        self.nodes[node.id] = node
        self.adjacency.setdefault(node.id, [])

    def add_edge(self, edge: _Edge, frm: str) -> None:
        self.adjacency.setdefault(frm, []).append(edge)


_graph: _Graph | None = None


def _build_graph() -> _Graph:
    g = _Graph()
    route_by_id = {r["id"]: r for r in data.routes()}

    # 1. stop nodes + in-route ride edges
    for route_id, detail in data.route_details().items():
        route = route_by_id.get(route_id, {})
        mode = route.get("type", "bus")
        short_name = route.get("shortName", "")
        stops = detail.get("stops", [])
        for i, s in enumerate(stops):
            node_id = f"{route_id}:{s['id']}"
            g.add_node(_Node(id=node_id, name=s["name"], lat=s["lat"], lng=s["lng"]))
            if i == 0:
                continue
            prev = stops[i - 1]
            prev_id = f"{route_id}:{prev['id']}"
            dist = _haversine_m((prev["lat"], prev["lng"]), (s["lat"], s["lng"]))
            seconds = dist / TRANSIT_SPEED_MPS + STOP_DWELL_SECONDS
            g.add_edge(_Edge(to=node_id, seconds=seconds, route_id=route_id, route_short_name=short_name, mode=mode), prev_id)
            g.add_edge(_Edge(to=prev_id, seconds=seconds, route_id=route_id, route_short_name=short_name, mode=mode), node_id)

    # 2. transfer edges between co-located stops on different routes
    all_nodes = list(g.nodes.values())
    cell = TRANSFER_RADIUS_M / 111_000  # ~degrees per meter, rough grid bucket
    buckets: dict[tuple[int, int], list[_Node]] = {}
    for n in all_nodes:
        key = (int(n.lat / cell), int(n.lng / cell))
        buckets.setdefault(key, []).append(n)

    for n in all_nodes:
        cx, cy = int(n.lat / cell), int(n.lng / cell)
        n_route = n.id.split(":", 1)[0]
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for other in buckets.get((cx + dx, cy + dy), []):
                    if other.id == n.id:
                        continue
                    other_route = other.id.split(":", 1)[0]
                    if other_route == n_route:
                        continue
                    dist = _haversine_m((n.lat, n.lng), (other.lat, other.lng))
                    if dist > TRANSFER_RADIUS_M:
                        continue
                    seconds = dist / WALK_SPEED_MPS + TRANSFER_PENALTY_SECONDS
                    g.add_edge(_Edge(to=other.id, seconds=seconds, route_id=None), n.id)
    return g


def _get_graph() -> _Graph:
    global _graph
    if _graph is None:
        _graph = _build_graph()
    return _graph


def warm_up() -> None:
    """Build the graph eagerly so the first /journeys request isn't slow."""
    _get_graph()


def _nearest_node(g: _Graph, lat: float, lng: float) -> tuple[_Node, float] | None:
    best: tuple[_Node, float] | None = None
    for n in g.nodes.values():
        d = _haversine_m((lat, lng), (n.lat, n.lng))
        if best is None or d < best[1]:
            best = (n, d)
    return best


def _dijkstra(
    g: _Graph,
    source: str,
    target: str,
    transfer_bias: float = 1.0,
    penalized_edges: frozenset[tuple[str, str]] = frozenset(),
    penalty: float = 2.5,
) -> list[tuple[str, _Edge | None]] | None:
    dist: dict[str, float] = {source: 0.0}
    prev: dict[str, tuple[str, _Edge]] = {}
    pq: list[tuple[float, str]] = [(0.0, source)]
    visited: set[str] = set()
    while pq:
        d, node = heapq.heappop(pq)
        if node in visited:
            continue
        visited.add(node)
        if node == target:
            break
        for edge in g.adjacency.get(node, []):
            weight = edge.seconds
            if edge.route_id is None:
                weight *= transfer_bias
            if (node, edge.to) in penalized_edges:
                weight *= penalty
            nd = d + weight
            if nd < dist.get(edge.to, math.inf):
                dist[edge.to] = nd
                prev[edge.to] = (node, edge)
                heapq.heappush(pq, (nd, edge.to))
    if target not in dist:
        return None
    path: list[tuple[str, _Edge | None]] = [(target, None)]
    cur = target
    while cur != source:
        p, edge = prev[cur]
        path.append((p, edge))
        cur = p
    path.reverse()
    return path


def _ride_edges(path: list[tuple[str, _Edge | None]]) -> set[tuple[str, str]]:
    """Node-to-node edges of the actual vehicle legs of a path (not walks)."""
    out: set[tuple[str, str]] = set()
    for i in range(1, len(path)):
        node_id, edge = path[i]
        if edge is not None and edge.route_id is not None:
            out.add((path[i - 1][0], node_id))
    return out


def _stop_dict(node: _Node) -> dict:
    return {"id": node.id, "name": node.name, "lat": node.lat, "lng": node.lng}


def _walk_leg(frm: dict, to: dict, seconds: float) -> dict:
    return {
        "mode": "walk",
        "routeShortName": None,
        "from": frm,
        "to": to,
        "polyline": [],
        "durationSeconds": round(seconds),
        "etaSeconds": None,
    }


def _path_to_itinerary(
    g: _Graph,
    path: list[tuple[str, _Edge | None]],
    origin_walk_s: float,
    dest_walk_s: float,
    origin_place: dict,
    dest_place: dict,
    depart_at: datetime,
) -> dict:
    legs: list[dict] = []
    if origin_walk_s > 5:
        legs.append(_walk_leg(origin_place, _stop_dict(g.nodes[path[0][0]]), origin_walk_s))

    i = 1
    while i < len(path):
        node_id, edge = path[i]
        if edge is None:
            i += 1
            continue
        if edge.route_id is None:
            prev_id = path[i - 1][0]
            legs.append(_walk_leg(_stop_dict(g.nodes[prev_id]), _stop_dict(g.nodes[node_id]), edge.seconds))
            i += 1
            continue
        # ride: extend while same route_id
        start_idx = i - 1
        route_id = edge.route_id
        seconds = 0.0
        polyline = [_stop_dict(g.nodes[path[start_idx][0]])]
        j = i
        while j < len(path) and path[j][1] is not None and path[j][1].route_id == route_id:
            seconds += path[j][1].seconds
            polyline.append(_stop_dict(g.nodes[path[j][0]]))
            j += 1
        legs.append(
            {
                "mode": edge.mode,
                "routeShortName": edge.route_short_name,
                "from": polyline[0],
                "to": polyline[-1],
                "polyline": [{"lat": p["lat"], "lng": p["lng"]} for p in polyline],
                "durationSeconds": round(seconds),
                "etaSeconds": 120,
            }
        )
        i = j

    if dest_walk_s > 5:
        legs.append(_walk_leg(_stop_dict(g.nodes[path[-1][0]]), dest_place, dest_walk_s))

    total = sum(leg["durationSeconds"] for leg in legs)
    transfers = max(0, sum(1 for leg in legs if leg["mode"] != "walk") - 1)
    arrive_at = depart_at + timedelta(seconds=total)
    return {
        "durationSeconds": total,
        "transfers": transfers,
        "departAt": depart_at.isoformat(),
        "arriveAt": arrive_at.isoformat(),
        "legs": legs,
    }


MAX_ALTERNATIVES = 4


def plan(
    from_lat: float,
    from_lng: float,
    to_lat: float,
    to_lng: float,
    depart_at: datetime | None = None,
) -> list[dict]:
    g = _get_graph()
    origin = _nearest_node(g, from_lat, from_lng)
    dest = _nearest_node(g, to_lat, to_lng)
    if origin is None or dest is None:
        return []
    origin_node, origin_dist = origin
    dest_node, dest_dist = dest
    if origin_dist > NEAREST_STOP_MAX_M or dest_dist > NEAREST_STOP_MAX_M:
        return []

    when = depart_at or datetime.now(timezone.utc)
    origin_place = {"id": "origin", "name": "Точка відправлення", "lat": from_lat, "lng": from_lng}
    dest_place = {"id": "destination", "name": "Точка призначення", "lat": to_lat, "lng": to_lng}

    results: list[dict] = []
    seen: set[tuple[str, ...]] = set()
    penalized: set[tuple[str, str]] = set()

    # Run several weighted searches to surface distinct alternatives:
    # fastest, fewer transfers, and routes avoiding edges already used above.
    rounds = [
        {"transfer_bias": 1.0, "penalized_edges": frozenset()},
        {"transfer_bias": 4.0, "penalized_edges": frozenset()},
        {"transfer_bias": 1.0, "penalized_edges": frozenset()},  # penalized below, after round 1
        {"transfer_bias": 2.0, "penalized_edges": frozenset()},  # penalized below, after round 2
    ]

    for i, cfg in enumerate(rounds):
        if len(results) >= MAX_ALTERNATIVES:
            break
        pen = frozenset(penalized) if i >= 2 else cfg["penalized_edges"]
        path = _dijkstra(g, origin_node.id, dest_node.id, transfer_bias=cfg["transfer_bias"], penalized_edges=pen)
        if path is None:
            continue
        key = tuple(node_id for node_id, _ in path)
        if key in seen:
            continue
        seen.add(key)
        penalized |= _ride_edges(path)
        itinerary = _path_to_itinerary(
            g,
            path,
            origin_dist / WALK_SPEED_MPS,
            dest_dist / WALK_SPEED_MPS,
            origin_place,
            dest_place,
            when,
        )
        results.append(itinerary)

    results.sort(key=lambda it: it["durationSeconds"])
    return results
