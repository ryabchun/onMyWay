from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import tickets, transit

app = FastAPI(title="onMyWay API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(transit.router)
app.include_router(tickets.router)
