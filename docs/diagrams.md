# Diagrams

## Containers

```mermaid
flowchart TB
    user["Passenger (browser / mobile)"]
    subgraph client[Client]
        PWA["React PWA + TS, MapLibre GL"]
    end
    subgraph backend[Backend - Docker Compose]
        API["FastAPI: REST + MVP simulation"]
        FIX["Fixtures + generated demo data"]
        DB[("Future DB: users / tickets / snapshots")]
    end
    subgraph external[External]
        MONO["Monobank sandbox / stub"]
        UZ["booking.uz.gov.ua deeplink"]
        TILES["Map tiles (OSM / MapTiler)"]
    end
    user --> PWA
    PWA -->|REST JSON| API
    PWA -->|vector tiles| TILES
    PWA -->|deeplink| UZ
    API -->|read / simulate| FIX
    API -->|invoice| MONO
    API -. future .-> DB
```

## Backend components

```mermaid
flowchart LR
    subgraph api[FastAPI]
        R["Routers"]
        JS["Journey fixtures"]
        LS["Simulated live feed"]
        TS["Ticket service"]
        AUTH["Demo profile + preferences"]
        FIX["Fixture loader"]
    end
    R --> JS
    R --> LS
    R --> TS
    R --> AUTH
    JS --> FIX
    LS --> FIX
    TS --> FIX
    TS --> MONO["Monobank sandbox / stub"]
```

## MVP transport data

```mermaid
flowchart LR
    subgraph fixtures[Local MVP data]
        C["cities.json"]
        R["zhytomyr_routes.json"]
        S["zhytomyr_stops.json"]
        V["zhytomyr_vehicles.json"]
        D["departures.json"]
        J["sample_journey.json"]
    end
    SIM["Simulation boundary: same API contract, no external transport calls"]
    fixtures --> SIM
    SIM --> API["FastAPI"]
    API --> WEB["React PWA"]
```

## UX navigation

```mermaid
flowchart LR
    subgraph tabs[Bottom navigation]
        T1["Route"]
        T2["Map"]
        T3["Departures"]
        T4["Tickets"]
        T5["More"]
    end
    T1 --> RES["Results (city or intercity)"]
    RES --> DET["Trip detail (live)"]
    RES --> TR["Train leg with UZ deeplink"]
    T2 --> MF["Line filter"]
    T3 --> SB["Stop board"]
    T4 --> BUY["Buy"]
    BUY --> QR["QR pass"]
    T5 --> SET["City / language"]
```

## Main user flow

```mermaid
flowchart TD
    A["Open app, Route tab"] --> B["Enter destination, origin is GPS"]
    B --> C["Results: pick an option"]
    C --> D["Trip detail: follow live vehicle"]
    D --> E{"Need a ticket?"}
    E -- yes --> F["Tickets: buy via Monobank sandbox, QR"]
    F --> G["Show QR to validator"]
    E -- no --> H["Ride"]
```
