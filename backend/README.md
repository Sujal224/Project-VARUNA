# VARUNA Marine Intelligence Backend

Operational marine intelligence, weather risk evaluation, PFZ detection, and navigational safety platform backend.

> **Status (Phase 1)**: Core FastAPI foundation, structured logging, configuration management, health check endpoint, and automated test suite. External providers (Open-Meteo, INCOIS), persistence (Firestore/Firebase), and AI modules are scheduled for subsequent implementation phases.

---

## Technology Stack

- **Runtime**: Python 3.13+
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (v0.115+)
- **Validation & Settings**: [Pydantic v2](https://docs.pydantic.dev/) & [pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
- **ASGI Server**: [Uvicorn](https://www.uvicorn.org/)
- **HTTP Client**: [HTTPX](https://www.python-httpx.org/)
- **Testing**: [Pytest](https://docs.pytest.org/)

---

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   ├── __init__.py
│   │   └── v1/
│   │       ├── __init__.py
│   │       └── health.py          # GET /api/v1/health
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py              # Pydantic BaseSettings environment config
│   │   └── logging.py             # Structured logger configuration
│   │
│   ├── middleware/                # Custom HTTP middleware (future)
│   ├── modules/                   # Domain modules (future)
│   ├── providers/                 # External service integrations (future)
│   ├── repositories/              # Persistence layer abstraction (future)
│   ├── schemas/                   # Shared Pydantic data schemas
│   │   ├── __init__.py
│   │   ├── health.py              # Health payload schema
│   │   └── response.py            # Unified API response envelope
│   │
│   ├── services/                  # Business logic services (future)
│   ├── __init__.py
│   └── main.py                    # FastAPI application definition and lifecycle
│
├── tests/
│   ├── __init__.py
│   └── test_health.py             # Automated unit & integration tests
│
├── scripts/                       # Operational and maintenance scripts
├── .env.example                   # Environment variable template
├── requirements.txt               # Pinned Python package dependencies
└── README.md                      # Project documentation
```

---

## Local Setup

### 1. Create a Python Virtual Environment

Using standard Python `venv`:
```bash
cd backend
python -m venv .venv
```

Or using `uv`:
```bash
cd backend
uv venv .venv
```

### 2. Activate the Virtual Environment

- **Windows (PowerShell)**:
  ```powershell
  .venv\Scripts\Activate.ps1
  ```
- **Windows (CMD)**:
  ```cmd
  .venv\Scripts\activate.bat
  ```
- **Linux / macOS**:
  ```bash
  source .venv/bin/activate
  ```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Copy the example configuration:
```bash
cp .env.example .env
```

---

## Running the Development Server

Start the Uvicorn ASGI server:

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Interactive API Documentation (Swagger UI)**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Alternative Documentation (ReDoc)**: [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **OpenAPI JSON Specification**: [http://localhost:8000/openapi.json](http://localhost:8000/openapi.json)

---

## Endpoints (Phase 1)

### Root
- **Route**: `GET /`
- **Description**: Returns service identity, version, and links to documentation.

### Health Check
- **Route**: `GET /api/v1/health`
- **Description**: Verifies that the FastAPI process is active and healthy.
- **Example Response**:
  ```json
  {
    "success": true,
    "data": {
      "status": "healthy"
    },
    "message": "VARUNA API is healthy"
  }
  ```

---

## Running Tests

Execute the automated test suite with `pytest`:

```bash
pytest tests/ -v
```
