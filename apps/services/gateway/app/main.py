"""API gateway / BFF.

Fronts the microservices (auth-service, transit-service, tickets-service)
behind the single REST surface the PWA already expects, so the frontend
needs zero changes. Routing is by path prefix; each request is forwarded
as-is (method, query, body, relevant headers) and the response is passed
back verbatim.
"""

import os

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

AUTH_URL = os.environ.get("AUTH_SERVICE_URL", "http://auth-service:8000")
TRANSIT_URL = os.environ.get("TRANSIT_SERVICE_URL", "http://transit-service:8000")
TICKETS_URL = os.environ.get("TICKETS_SERVICE_URL", "http://tickets-service:8000")

app = FastAPI(title="onMyWay gateway", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
    allow_methods=["*"],
    allow_headers=["*"],
)

client = httpx.AsyncClient(timeout=10.0, trust_env=False)


def _target(path: str) -> str:
    if path.startswith("/auth") or path.startswith("/me"):
        return AUTH_URL
    if (
        path.startswith("/tickets")
        or path == "/validate"
        or path.startswith("/payments")
        or "/ticket-products" in path
    ):
        return TICKETS_URL
    # /config, /cities, /stops, /journeys, /uz, and default fall through here
    return TRANSIT_URL


HOP_BY_HOP = {"connection", "keep-alive", "transfer-encoding", "content-encoding", "content-length"}


@app.get("/health", tags=["system"])
async def health():
    services = {"auth-service": AUTH_URL, "transit-service": TRANSIT_URL, "tickets-service": TICKETS_URL}
    results = {}
    for name, url in services.items():
        try:
            r = await client.get(f"{url}/health", timeout=3.0)
            results[name] = r.json() if r.status_code == 200 else {"status": "error"}
        except httpx.HTTPError:
            results[name] = {"status": "unreachable"}
    ok = all(v.get("status") == "ok" for v in results.values())
    return {"status": "ok" if ok else "degraded", "services": results}


# Registered after /health so the explicit route above takes precedence.
@app.api_route(
    "/{full_path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
)
async def proxy(full_path: str, request: Request):
    path = "/" + full_path
    base = _target(path)
    headers = {k: v for k, v in request.headers.items() if k.lower() not in ("host", "content-length")}
    body = await request.body()
    upstream = await client.request(
        request.method,
        base + path,
        params=request.query_params,
        content=body,
        headers=headers,
    )
    response_headers = {
        k: v for k, v in upstream.headers.items() if k.lower() not in HOP_BY_HOP
    }
    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        headers=response_headers,
        media_type=upstream.headers.get("content-type"),
    )
