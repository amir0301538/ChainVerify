# API (Phase 1)

Base URL: `http://127.0.0.1:3000/api/v1`  
Swagger UI: `http://127.0.0.1:3000/api/docs`

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1` | Service info |
| GET | `/api/v1/health` | Liveness + optional Mongo ping + missing env hints |

Auth, products, shipments, and chain write APIs are **out of scope** for Phase 1.
