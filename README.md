# VARUNA Marine Intelligence Backend

Operational marine intelligence, weather risk evaluation, PFZ detection, and navigational safety platform backend.

> **Status (Phase 2A)**: Core FastAPI foundation, structured logging, configuration management, health check endpoint, Firebase Admin SDK integration, and native asynchronous Google Cloud Firestore repository foundation. External providers (Open-Meteo, INCOIS), authentication, and AI modules are scheduled for subsequent implementation phases.

---

## Technology Stack

- **Runtime**: Python 3.13+
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (v0.115+)
- **Validation & Settings**: [Pydantic v2](https://docs.pydantic.dev/) & [pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
- **ASGI Server**: [Uvicorn](https://www.uvicorn.org/)
- **HTTP Client**: [HTTPX](https://www.python-httpx.org/)
- **Cloud Persistence**: [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup) & [Google Cloud Firestore AsyncClient](https://cloud.google.com/python/docs/reference/firestore/latest)
- **Testing**: [Pytest](https://docs.pytest.org/) & [AnyIO](https://anyio.readthedocs.io/)

---

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   ├── __init__.py
│   │   └── v1/
│   │       ├── __init__.py
│   │       └── health.py              # GET /api/v1/health
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py                  # Pydantic BaseSettings environment config
│   │   ├── firebase.py                # Firebase Admin & Firestore AsyncClient manager
│   │   └── logging.py                 # Structured logger configuration
│   │
│   ├── middleware/                    # Custom HTTP middleware (future)
│   ├── modules/                       # Domain modules (future)
│   ├── providers/                     # External data providers (INCOIS, IMD, Open-Meteo)
│   ├── repositories/                  # Persistence layer abstraction
│   │   ├── __init__.py
│   │   ├── base.py                    # Abstract BaseRepository[T] contract
│   │   └── firestore_base.py          # Generic async FirestoreBaseRepository[T]
│   │
│   ├── schemas/                       # Shared Pydantic data schemas
│   │   ├── __init__.py
│   │   ├── health.py                  # Health payload schema
│   │   ├── provenance.py              # Data provenance and integrity metadata
│   │   └── response.py                # Unified API response envelope
│   │
│   ├── services/                      # Business logic services (future)
│   ├── __init__.py
│   └── main.py                        # FastAPI application definition and lifecycle
│
├── tests/
│   ├── __init__.py
│   ├── test_firebase.py               # Firebase initialization and lifecycle unit tests
│   ├── test_firestore_repository.py   # Async Firestore repository unit tests (mocked)
│   └── test_health.py                 # Automated unit & integration tests
│
├── scripts/                           # Operational and maintenance scripts
├── .env.example                       # Environment variable template
├── requirements.txt                   # Pinned Python package dependencies
└── README.md                          # Project documentation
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

Configure Firebase credentials as appropriate:
- **Production / Cloud**: Relies on Google **Application Default Credentials (ADC)** or ambient cloud environment metadata.
- **Local Development**: You may specify `FIREBASE_CREDENTIALS_PATH=/path/to/serviceAccount.json` or use `gcloud auth application-default login`.
- **Local Testing / Emulator**: Set `FIRESTORE_EMULATOR_HOST=localhost:8080` to direct all operations to the local Firestore Emulator without credentials.

> **Security Note**: Never commit service-account JSON files to version control. Credentials are excluded via `.gitignore` as a defense-in-depth practice.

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

## Architecture Principles

1. **Async Persistence Flow**:
   ```
   FastAPI Route -> Async Service -> Async Repository -> Firestore AsyncClient
   ```
2. **Provider / Repository Separation**:
   - `app/providers/` handle ingestion from external services (INCOIS, IMD, Open-Meteo). Providers never query Firestore.
   - `app/repositories/` handle VARUNA-owned persistence. Repositories return strongly typed Pydantic models.
3. **Data Integrity & Provenance**:
   - `ProvenanceMetadata` records source provider, observation time, ingestion timestamp, validity window, data type, and confidence score.

---

## Running Tests

Execute the automated test suite with `pytest`:

```bash
pytest tests/ -v
```

All unit tests use mock clients to guarantee **zero network traffic to production Google Cloud Firestore**.
