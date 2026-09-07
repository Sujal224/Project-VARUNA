# VARUNA Marine Intelligence Backend

Operational marine intelligence, weather risk evaluation, PFZ detection, and navigational safety platform backend.

> **Status (Phase 3C)**: Core FastAPI foundation, structured logging, configuration management, health check endpoint, Firebase Admin SDK integration, native asynchronous Google Cloud Firestore repository foundation, Firebase Authentication ID token verification, user profile onboarding/management, Role-Based Access Control (RBAC), Open-Meteo Marine API vertical slice, and official India Meteorological Department (IMD) Marine Warnings vertical slice.

---

## Technology Stack

- **Runtime**: Python 3.13+
- **Framework**: [FastAPI](https://fastapi.tiangolo.com/) (v0.115+)
- **Validation & Settings**: [Pydantic v2](https://docs.pydantic.dev/) & [pydantic-settings](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
- **ASGI Server**: [Uvicorn](https://www.uvicorn.org/)
- **HTTP Client**: [HTTPX](https://www.python-httpx.org/) (async requests with bounded timeouts)
- **Authentication**: [Firebase Admin SDK](https://firebase.google.com/docs/auth/admin/verify-id-tokens) (ID token verification)
- **Cloud Persistence**: [Google Cloud Firestore AsyncClient](https://cloud.google.com/python/docs/reference/firestore/latest)
- **Testing**: [Pytest](https://docs.pytest.org/) & [AnyIO](https://anyio.readthedocs.io/)

---

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   ├── __init__.py
│   │   ├── deps.py                    # Security & Auth dependencies (get_current_user, require_roles)
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── auth.py                # Authentication & User Profile endpoints (/api/v1/auth)
│   │       ├── health.py              # GET /api/v1/health
│   │       └── marine.py              # GET /api/v1/marine/conditions, GET /api/v1/marine/warnings
│   │
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py                  # Pydantic BaseSettings environment config
│   │   ├── firebase.py                # Firebase Admin & Firestore AsyncClient manager
│   │   ├── logging.py                 # Structured logger configuration
│   │   └── security.py                # Firebase token verification adapter
│   │
│   ├── middleware/                    # Custom HTTP middleware (future)
│   ├── modules/                       # Domain modules (future)
│   ├── providers/                     # External data providers (Open-Meteo, IMD)
│   │   ├── __init__.py
│   │   └── marine/
│   │       ├── __init__.py
│   │       ├── base.py                # BaseMarineProvider interface & custom exceptions
│   │       ├── imd.py                 # Official IMD Marine Warning API async client
│   │       └── open_meteo.py          # Open-Meteo Marine API async client
│   │
│   ├── repositories/                  # Persistence layer abstraction (VARUNA-owned data)
│   │   ├── __init__.py
│   │   ├── base.py                    # Abstract BaseRepository[T] contract
│   │   ├── firestore_base.py          # Generic async FirestoreBaseRepository[T]
│   │   └── user_repository.py         # User profile persistence (users/{uid})
│   │
│   ├── schemas/                       # Shared Pydantic data schemas
│   │   ├── __init__.py
│   │   ├── health.py                  # Health payload schema
│   │   ├── marine.py                  # Marine measurements and conditions schemas
│   │   ├── marine_warning.py          # Official IMD marine warnings and bulletin schemas
│   │   ├── provenance.py              # Data provenance and integrity metadata
│   │   ├── response.py                # Unified API response envelope
│   │   └── user.py                    # User identity, profile, and RBAC schemas
│   │
│   ├── services/                      # Business logic services
│   │   ├── __init__.py
│   │   ├── marine_service.py          # Marine conditions orchestration and normalization
│   │   └── marine_warning_service.py  # IMD warning orchestration and normalization
│   │
│   ├── __init__.py
│   └── main.py                        # FastAPI application definition and lifecycle
│
├── tests/
│   ├── __init__.py
│   ├── test_auth.py                   # Firebase Authentication & Profile endpoints unit tests
│   ├── test_firebase.py               # Firebase initialization and lifecycle unit tests
│   ├── test_firestore_repository.py   # Async Firestore repository unit tests (mocked)
│   ├── test_health.py                 # Automated unit & integration tests for health endpoints
│   ├── test_marine.py                 # Marine conditions endpoint & Open-Meteo provider unit tests
│   ├── test_marine_warnings.py        # IMD marine warnings endpoint & provider unit tests
│   └── test_rbac.py                   # Role-based access control and 401 vs 403 unit tests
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

## Marine Intelligence & Open-Meteo Provider (Phase 3A)

### 1. Architecture Flow

```
GET /api/v1/marine/conditions (FastAPI Route)
    ↓
MarineService (Business Logic & Normalization)
    ↓
OpenMeteoMarineProvider (BaseMarineProvider Async HTTP Client)
    ↓
Official Open-Meteo Marine API (https://api.open-meteo.com/v1/marine)
```

### 2. Endpoint Specification

**`GET /api/v1/marine/conditions`** (Public Endpoint)

| Parameter | Type | Required | Description | Constraints |
|---|---|---|---|---|
| `latitude` | `float` | Yes | Target geographical latitude in decimal degrees | `-90.0` to `90.0` |
| `longitude` | `float` | Yes | Target geographical longitude in decimal degrees | `-180.0` to `180.0` |
| `forecast_hours` | `int` | No | Forecast time series window (default `24`) | `1` to `168` (max 7 days) |

Example:
```http
GET /api/v1/marine/conditions?latitude=22.80&longitude=87.92&forecast_hours=24
```

### 3. Open-Meteo Marine Variables

The provider queries the following 9 variables:

- `wave_height` (Significant wave height, meters)
- `wave_direction` (Dominant wave direction, degrees)
- `wave_period` (Dominant wave period, seconds)
- `swell_wave_height` (Swell wave height, meters)
- `swell_wave_direction` (Swell wave direction, degrees)
- `swell_wave_period` (Swell wave period, seconds)
- `sea_surface_temperature` (Sea surface temperature, °C)
- `ocean_current_velocity` (Ocean current speed, m/s)
- `ocean_current_direction` (Ocean current direction, degrees)

### 4. Data Provenance & Integrity

- **Provenance Semantics**:
  - `source = "open-meteo"`
  - `data_type = "forecast"` (for hourly forecast steps)
  - `data_type = "forecast_current"` (for current conditions)
- **Strict Data Integrity**:
  - Missing or `null` values returned by upstream models (e.g., near shorelines outside ocean model domains) are strictly preserved as `null`.
  - The system **never** substitutes `0.0`, fabricates fallback data, or estimates missing values.
  - If upstream fails, the API returns `HTTP 502 Bad Gateway`.
- **Zero Database Persistence**: Marine data in Phase 3A is processed in-flight through the provider/service layer without persistence to Firestore.

### 5. Attribution and Authority Notice

- **Attribution**: Marine and weather data by [Open-Meteo.com](https://open-meteo.com/) under [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
- **Important Notice**: Open-Meteo provides global numerical model forecasts (such as ECMWF, GFS, and MFWAM). It is **not** an official Indian marine or meteorological authority. Integration with official Indian oceanographic and meteorological authorities ([INCOIS](https://incois.gov.in/) and [IMD](https://mausam.imd.gov.in/)) will be implemented as separate, dedicated providers in subsequent project phases.

---

## IMD Marine Warnings Architecture (Phase 3C)

### 1. Request Flow

```
Client / Frontend
    ↓
GET /api/v1/marine/warnings?warning_type=...
    ↓
MarineWarningService (app/services/marine_warning_service.py)
    ↓
IMDMarineWarningProvider (app/providers/marine/imd.py)
    ↓ (X-Api-Key + Authorization: Bearer <JWT>)
Official IMD API Gateway (https://api.imd.gov.in/api/v1)
    ├── /portwarning
    ├── /seabulletin
    ├── /coastalbulletin
    └── /fishermen_warning
```

### 2. Dual-Part Authentication Model

The official IMD API gateway (`api.imd.gov.in`) requires institutional credentials:
- **`X-Api-Key`**: Institutional API key assigned by IMD.
- **`Authorization: Bearer <JWT>`**: Ephemeral or provisioned JWT token.
- **`Accept: application/json`**: Content negotiation header.

> [!IMPORTANT]
> **Controlled Failure When Unconfigured**: If `IMD_API_KEY` or `IMD_API_TOKEN` is not configured in the environment, the endpoint immediately returns `HTTP 503 Service Unavailable` with the controlled message:
> `"IMD marine warning service is not configured. Institutional credentials required."`
> Credentials are never hardcoded, never defaulted to fake values, and never leaked in logs, exceptions, or responses.

### 3. Endpoints and Capabilities

- **`GET /api/v1/marine/warnings`**: Retrieves active warnings across all categories or filtered by `warning_type`:
  - `sea_bulletin`: Queries only `/seabulletin` for high-seas weather bulletins (outside 75 km of shore).
  - `coastal_bulletin`: Queries only `/coastalbulletin` for coastal strip bulletins (within 75 km of shore).
  - `port_warning`: Queries only `/portwarning` for cautionary signals hoisted at ports (e.g. Local Cautionary Signal No. 3).
  - `fishermen_warning`: Queries only `/fishermen_warning` for direct advisories for artisanal and commercial fishermen.
- **Unfiltered Controlled Aggregation**:
  - When no `warning_type` is supplied, all four endpoints are queried concurrently via `fetch_all_warnings()`.
  - Failures are not silently discarded: any individual category failure is tracked in `failed_categories: List[str]` in the response payload.
  - If all upstream endpoints fail, a controlled `HTTP 502 Bad Gateway` is returned.

### 4. Controlled Status Code Mapping

| Scenario | HTTP Status | Response Message |
| :--- | :--- | :--- |
| Missing IMD API credentials | `503 Service Unavailable` | "IMD marine warning service is not configured. Institutional credentials required." |
| Upstream IMD timeout | `502 Bad Gateway` | "Upstream IMD marine warning service timed out." |
| Upstream IMD HTTP / transport / schema error | `502 Bad Gateway` | "Upstream IMD marine warning service error." |
| Unexpected internal application failure | `500 Internal Server Error` | "An unexpected internal server error occurred while processing marine warnings." |

### 5. Data Integrity & Non-Fabrication Rules

- **Zero Mock / Synthetic Data**: The backend **never** fabricates fake marine warnings to make the API appear active.
- **Zero Fabricated Geometries**: IMD does not publish machine-readable polygon geometries in its bulletin APIs; VARUNA preserves the official layer/port name verbatim and does not construct synthetic spatial coordinates.
- **No Invented Severity Levels**: Port warning signals are preserved directly as `port_signal` (or within structured details); the system never converts signals into manufactured generic severity rankings.
- **Intentional Parameter Normalization**: `MarineWarningDetails` strictly normalizes known parameters (`wind`, `weather`, `visibility`, `sea_condition`, `synoptic_situation`, `port_signal`, `port_warning`, `fishermen_advisory`) with `extra="forbid"`, preventing blind mirroring of arbitrary upstream JSON.
- **Verbatim Text Preservation**: Original narrative descriptions of wind, weather, sea condition, visibility, and port signals are preserved exactly as issued by the IMD forecasters.
- **Provenance**: All records are tagged with `source = "imd"` and `data_type = "official_advisory"`.
- **Attribution**: Meteorological data provided by the India Meteorological Department (IMD), Ministry of Earth Sciences, Government of India.

---


## Authentication & Authorization Architecture (Phase 2B)

### 1. Request Flow

```
Firebase Authentication (Client / React Native)
    ↓
Authorization: Bearer <Firebase ID token>
    ↓
FastAPI HTTPBearer
    ↓
Firebase Admin SDK: verify_id_token()
    ↓
AuthenticatedIdentity (AuthN: uid, email, phone_number)
    ↓
UserRepository → Firestore users/{uid}
    ↓
UserProfile (AuthZ: role, status, profile attributes)
    ↓
require_roles(*allowed_roles)
    ↓
Protected Route Handler
```

### 2. Bearer Token Usage

All authenticated endpoints require an HTTP `Authorization` header:

```http
Authorization: Bearer <Firebase_ID_Token>
```

- Tokens are verified statelessly by the backend using the official `firebase-admin` SDK.
- The backend does not issue tokens, store tokens, handle refresh tokens, or manage public key certificates directly.

### 3. Authentication & Profile Endpoints

All routes are mounted under `/api/v1/auth`:

| Method | Endpoint | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/verify` | Valid Bearer Token | Verifies token validity without side-effects. Returns `uid`, `email`, `phone_number`, and `profile_exists: bool`. Does **not** create a Firestore document. |
| `POST` | `/api/v1/auth/profile` | Valid Bearer Token | Explicit onboarding endpoint. Initializes `UserProfile` with default role `FISHERMAN` and status `ACTIVE`. Rejects duplicates with `HTTP 409 Conflict`. |
| `GET` | `/api/v1/auth/profile` | Valid Bearer + Registered User | Returns the current user's profile and assigned role from `users/{uid}`. |
| `PATCH` | `/api/v1/auth/profile` | Valid Bearer + Registered User | Updates non-privileged self-service profile fields (`display_name`, `phone_number`, `vessel_id`). |

### 4. User Profile & Persistence Concept

- **Document Location**: Firestore collection `users/{uid}` where document ID equals the Firebase Authentication UID.
- **Privilege Separation**:
  - `AuthenticatedIdentity` holds raw verified credentials from the Firebase token (AuthN).
  - `UserProfile` holds application-level data and authorization controls (AuthZ).
  - Clients can never set or modify `role`, `status`, `id`, `created_at`, or timestamps during onboarding or profile updates.

### 5. Role-Based Access Control (RBAC)

The platform supports three distinct roles:
- **`FISHERMAN`** (default): Mariners, fishermen, and vessel operators. Standard access to maritime weather advisories, PFZ zones, and personal vessel settings.
- **`OPERATOR`**: Coast guard, port authority, or coastal monitoring operators. Access to fleet oversight and regional alerting dashboards.
- **`ADMIN`**: Platform administrators. Access to system configurations and administrative functions.

Route protection is implemented via reusable dependency factories:
```python
@router.get("/operator-route")
async def operator_dashboard(
    user: UserProfile = Depends(require_roles(UserRole.OPERATOR, UserRole.ADMIN))
):
    ...
```

### 6. Strict HTTP 401 vs 403 Separation

The backend strictly distinguishes authentication failures from authorization failures:

| Scenario | HTTP Status | Error Detail |
|---|---|---|
| Missing `Authorization` header | `401 Unauthorized` | "Missing Authorization header." |
| Malformed header or non-Bearer scheme | `401 Unauthorized` | "Invalid authentication scheme. 'Bearer <token>' required." |
| Expired Firebase ID token | `401 Unauthorized` | "Firebase ID token has expired. Please refresh session." |
| Invalid token signature or payload | `401 Unauthorized` | "Invalid Firebase authentication token." |
| User authenticated but no profile in Firestore | `403 Forbidden` | "User profile not found. Onboarding required." |
| User account is marked `SUSPENDED` | `403 Forbidden` | "Account is suspended. Access denied." |
| User role not in allowed roles for route | `403 Forbidden` | "Forbidden: Insufficient privileges for this resource." |

---

## Architecture Principles

1. **Async Persistence Flow**:
   ```
   FastAPI Route -> Async Service -> Async Repository -> Firestore AsyncClient
   ```
2. **Provider / Repository Separation**:
   - `app/providers/` handle ingestion from external services (Open-Meteo, and future INCOIS, IMD). Providers never query Firestore.
   - `app/repositories/` handle VARUNA-owned persistence. Repositories return strongly typed Pydantic models.
3. **Data Integrity & Provenance**:
   - `ProvenanceMetadata` and `MarineMeasurement` record source provider, observation time, ingestion timestamp, validity window, data type, and units.

---

## Running Tests

Execute the automated test suite with `pytest`:

```bash
pytest tests/ -v
```

All unit tests use mock clients to guarantee **zero network traffic to external services or production Google Cloud / Firebase**. Tests run completely offline and require no credentials or emulator.
