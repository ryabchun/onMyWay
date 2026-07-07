# onMyWay

Unified public transport app for Ukrainian cities: route planning, simulated vehicles, tickets.

Monorepo: `apps/web` (PWA), `apps/services/*` (backend microservices: `gateway`, `auth-service`, `transit-service`, `tickets-service`), `packages/contract` (API contract).

## MVP data policy

For the MVP, the app does not pull transport positions, departures, routes, or schedules from live city APIs. `transit-service` serves local GTFS-shaped fixtures and simulates live vehicles by moving them along the real Zhytomyr route shapes, so the frontend can be built against stable, realistic-looking responses before provider integrations are ready.

## Backend architecture

The backend is split into small FastAPI microservices behind a `gateway` (BFF) that exposes the single REST surface described by `packages/contract/openapi.yaml`. See [docs/internal.md](docs/internal.md) for the service boundaries.

See [internal docs](docs/internal.md) for the current architecture and the boundary between MVP simulation and future real-time adapters.
