# Internal Docs

## Current MVP scope

onMyWay is a monorepo with these main parts:

- `apps/web`: React PWA for route search, map, departures, tickets, and settings.
- `apps/services/gateway`: BFF/reverse proxy — the only backend host the frontend talks to. Exposes the stable REST contract and forwards each request to the owning microservice.
- `apps/services/auth-service`: registration/login (JWT), user profile/preferences. Own SQLite DB.
- `apps/services/transit-service`: cities, routes, stops, places search, `/journeys`, `/uz/schedule`, and the simulated live vehicle feed.
- `apps/services/tickets-service`: ticket products, purchase, simulated Monobank sandbox webhook, signed QR pass issuance/validation. Own SQLite DB.
- `packages/contract`: OpenAPI contract used to generate frontend API types.

The backend is split into small services to demonstrate the target service boundaries for auth, transit data, ticketing, and the gateway. No Celery/Redis/queues were introduced: services communicate over HTTP, each service owns its own SQLite storage where needed, and the whole stack still runs with one `docker compose up`.

The MVP keeps the public API shape close to the planned production product, but data is intentionally fixture-backed and simulation-ready. We are not integrating live transport providers yet.

## Transport data policy

For MVP work, do not pull vehicle positions, departures, route networks, or city schedules from external city APIs. `transit-service` returns deterministic local data from `apps/services/transit-service/app/fixtures`, or generated simulation data behind the same endpoints.

Current transport behavior:

- Cities are listed from `cities.json`.
- Zhytomyr routes, stops, route details, departures, and sample journeys are fixture-backed.
- Zhytomyr vehicle positions are _simulated_: `transit-service` spawns virtual vehicles on every real route shape (from the route-network fixture) and moves them along that shape each tick (bouncing at the endpoints), rather than replaying a static snapshot. No DozoR/ua-gis/etc. integration.
- Other cities can appear in city metadata for UI exploration, but their network/live data may be empty until we add fixtures or simulations for them.
- `/cities/{cityId}/vehicles` returns a `VehicleFeed` with `freshness.source = simulated` for MVP data.
- `/stops/{stopId}/departures` returns fixture-backed departures.
- `/journeys` for Zhytomyr runs an in-house Dijkstra router (`transit-service/app/router.py`) over a graph built from the route network fixture: stops are nodes, consecutive stops on a route are ride edges, and co-located stops on different routes get walking "transfer" edges. It uses the actual `from`/`to` coordinates from the request and returns route alternatives. If no path is found (for example, a point is far from any stop) or the city is not Zhytomyr, it falls back to the `sample_journey.json` fixture. Far destinations (>30km) return the intercity fixture with a UZ handoff.

Keep endpoint names and response schemas stable while changing internals. The frontend should not need to know whether data came from a fixture, a simulator, or a future real provider.

## Future provider integrations

Real provider adapters are out of MVP scope. When we add them later, they should sit behind the same API contract, live inside `transit-service`, and normalize provider-specific data into the existing models:

- `Route`
- `RouteDetail`
- `Stop`
- `VehicleFeed`
- `Departure`
- `Itinerary`

Planned provider work should be isolated behind service/adaptor boundaries inside `transit-service`, not called directly from React components. The frontend should continue to call the `gateway` only.

## Local development

Install dependencies:

```sh
npm install
```

Start the web app:

```sh
npm run -w apps/web dev
```

Start the backend (all four services + web):

```sh
docker compose -f infra/docker-compose.yml up --build
```

Or run a single service locally, e.g. transit-service:

```sh
cd apps/services/transit-service
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The gateway listens on `:8000` (same port the frontend already targets via `VITE_API_BASE_URL`); the other services are internal-only on the compose network.

Regenerate frontend API types after editing `packages/contract/openapi.yaml`:

```sh
npm run gen:api
```
