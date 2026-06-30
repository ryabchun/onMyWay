# Diagrams

## Containers

```mermaid
flowchart TB
    user["Passenger (browser / mobile)"]
    subgraph client[Client]
        PWA["React PWA + TS, MapLibre GL"]
    end
    subgraph backend[Backend - Docker Compose]
        API["FastAPI: REST + auth + orchestration"]
        OTP["OpenTripPlanner: routing (Lviv)"]
        DB[("PostgreSQL: users / tickets / snapshots")]
    end
    subgraph external[External]
        SRC["Transport sources: DozoR, ua-gis, Kyiv, Sumy"]
        MONO["Monobank sandbox"]
        UZ["booking.uz.gov.ua"]
        TILES["Map tiles (OSM / MapTiler)"]
    end
    user --> PWA
    PWA -->|REST JSON| API
    PWA -->|vector tiles| TILES
    PWA -->|deeplink| UZ
    API -->|plan| OTP
    API --> DB
    API -->|poll / pull| SRC
    API -->|invoice| MONO
    API -->|schedule read| UZ
```

## Backend components

```mermaid
flowchart LR
    subgraph api[FastAPI]
        R["Routers"]
        JS["Journey service"]
        LS["Live service"]
        TS["Ticket service"]
        AUTH["Auth (JWT)"]
        REG["Adapter registry"]
        CACHE["Cache + snapshot"]
        POLL["Async poller"]
    end
    R --> JS
    R --> LS
    R --> TS
    R --> AUTH
    JS --> ROUTE["in-house Dijkstra / OTP"]
    LS --> REG
    POLL --> REG
    REG --> CACHE
    TS --> MONO["Monobank"]
    TS --> DB[("DB")]
    AUTH --> DB
```

## City adapters

```mermaid
flowchart LR
    subgraph adapters[City adapters to GTFS / GTFS-RT]
        A1["DozoR (Zhytomyr)"]
        A2["ua-gis (Lviv)"]
        A3["Kyiv ArcGIS"]
        A4["Sumy protobuf"]
    end
    CORE["Core: normalizer + cache + health"]
    A1 --> CORE
    A2 --> CORE
    A3 --> CORE
    A4 --> CORE
    CORE --> ROUTE["Routing"]
    CORE --> API["API"]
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
