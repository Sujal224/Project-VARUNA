# VARUNA Backend Engineering Rules

This document establishes the mandatory engineering contract for the Project VARUNA standalone backend repository (`Project-VARUNA-backend`). Every human developer and AI agent working on this repository must strictly adhere to these rules.

---

## 1. Repository Scope
- This repository contains backend code only.
- `app/` is the application source of truth.
- `tests/` contains the backend test suite.
- Frontend code belongs to the separate frontend repository (`Project-VARUNA`).
- Backend agents must never modify frontend repositories unless explicitly instructed.
- All backend operational and maintenance scripts reside in `scripts/`.
- Runtime configuration templates reside in `.env.example`.

---

## 2. Architecture Rules

### Current Architecture
```
FastAPI Application (app/main.py)
 ├── API routes (app/api/)
 │     ├── deps.py              # Shared dependency injection (auth, RBAC, repositories, services)
 │     └── v1/
 │           ├── auth.py        # Identity, profile, and onboarding routes (/api/v1/auth)
 │           ├── health.py      # System & passive provider health checks (/api/v1/health)
 │           ├── marine.py      # Marine conditions & warnings (/api/v1/marine)
 │           └── pfz.py         # Potential Fishing Zone advisories (/api/v1/pfz)
 ├── services (app/services/)
 │     ├── base.py              # Base service abstraction and ServiceResult[T]
 │     ├── marine_service.py    # Marine weather & ocean conditions orchestration
 │     ├── marine_warning_service.py # Official IMD marine warning orchestration
 │     └── pfz_service.py       # PFZ advisory caching and retrieval service
 ├── providers (app/providers/)
 │     └── marine/
 │           ├── base.py        # BaseMarineProvider interface & custom exceptions
 │           ├── open_meteo.py  # Open-Meteo Marine API client (CC BY 4.0)
 │           └── imd.py         # Official IMD Marine Warning gateway client
 ├── repositories (app/repositories/)
 │     ├── base.py              # Generic BaseRepository[T] contract
 │     ├── firestore_base.py    # Generic async FirestoreBaseRepository[T]
 │     ├── user_repository.py   # User profile persistence (users/{uid})
 │     └── pfz_repository.py    # Normalized PFZ advisory cache storage
 ├── schemas (app/schemas/)
 │     ├── health.py            # Component & dependency health schemas
 │     ├── marine.py            # Marine measurements & conditions schemas
 │     ├── marine_warning.py    # Official IMD warning & bulletin schemas
 │     ├── pfz.py               # PFZ sector, coordinate, and advisory schemas
 │     ├── provenance.py        # DataType enum & ProvenanceMetadata contract
 │     ├── response.py          # Unified ApiResponse[T] envelope
 │     └── user.py              # AuthenticatedIdentity, UserProfile, RBAC schemas
 ├── middleware (app/middleware/)
 │     ├── correlation.py       # X-Request-ID tracing (accepts X-Correlation-ID fallback)
 │     └── logging.py           # Structured request/response logging
 └── core (app/core/)
       ├── config.py            # Pydantic BaseSettings environment configuration
       ├── firebase.py          # Firebase Admin SDK & Firestore AsyncClient lifecycle
       ├── logging.py           # Structured logging setup
       ├── security.py          # Firebase ID token verification adapter
       └── cache.py             # Bounded in-memory TTL cache with monotonic expiry & LRU eviction
```

> **Note on `deps.py`**: Shared dependency injection functions (`get_current_identity`, `get_current_user`, `require_roles`, `get_user_repository`) reside at [`app/api/deps.py`](file:///D:/VARUNA%20Project/Project-VARUNA-backend/app/api/deps.py), directly under `app/api/`, not within `app/api/v1/`.

### Infrastructure Stack
- **Framework**: FastAPI (v0.115+) on Uvicorn ASGI server
- **Validation**: Pydantic v2 & `pydantic-settings`
- **Authentication**: Firebase Authentication (stateless ID token verification via Firebase Admin SDK)
- **Cloud Persistence**: Google Cloud Firestore (`AsyncClient` for VARUNA-owned entities)
- **HTTP Client**: HTTPX (asynchronous, bounded timeouts, connection pooling)
- **Observability**: Structured JSON logging with request correlation tracking (`X-Request-ID` canonical response header; `X-Correlation-ID` accepted only as a fallback request header)
- **Caching**: In-memory bounded TTL cache (`app/core/cache.py`) with monotonic expiry and LRU eviction; request-local cache status tracked via `ServiceResult.cache_hit` and exposed in the `X-Cache: HIT | MISS` response header
- **Data Integrity**: Unified data provenance tracking (`ProvenanceMetadata` and `DataType` enum)

### Core Architectural Rules
- **Inspect existing architecture before creating a new abstraction.**
- **Reuse existing patterns when appropriate.** Follow established precedents across services, repositories, and providers.
- **Do not duplicate services, repositories, providers, schemas, or utilities.** Always check existing modules before authoring new code.
- **Architectural layer rule**:
  - Helper modules and utility functions inside existing layers (e.g., adding a helper in `app/services/` or `app/core/`) are normal and do not require architectural review by themselves.
  - New domain modules can be introduced when justified (e.g., under `app/modules/`).
  - Introducing major infrastructure such as Redis, Celery/ARQ, a SQL database, or another external persistence/queue layer requires explicit architectural review and approval.
- **Keep provider-specific logic inside providers.** Providers handle upstream protocol, HTTP headers, authentication, error mapping, and low-level payload parsing. Providers must never query Firestore or handle business workflows.
- **Keep persistence logic inside repositories.** Repositories encapsulate database access (Firestore), collection naming, query filters, and document serialization. Repositories must never make external HTTP calls.
- **Keep business logic inside services.** Services orchestrate repositories and providers, enforce business rules, calculate derived metrics, coordinate caching, and return `ServiceResult[T]`.
- **Keep API transport concerns inside routes/dependencies.** Routes handle HTTP methods, path routing, status codes, query/path parameters, dependency injection, unwrapping `ServiceResult.data`, and setting headers such as `X-Cache`.
- **Keep validation contracts in schemas.** All request payloads, response bodies, and internal domain contracts must be strongly typed Pydantic models.
- **Do not bypass established layers without explicit justification.** Routes must never directly call database drivers or raw external HTTP endpoints.

---

## 3. Understand Before Implementing

For every non-trivial task, follow this linear lifecycle:

```
UNDERSTAND
   ↓
RESEARCH
   ↓
 PLAN
   ↓
REVIEW
   ↓
IMPLEMENT
   ↓
  TEST
   ↓
 VERIFY
   ↓
REVIEW DIFF
   ↓
 COMMIT
```

- **Inspect existing code before proposing implementation.**
- **Identify existing components:**
  - existing related functionality
  - existing schemas
  - existing providers
  - existing services
  - existing repositories
  - existing tests
  - existing configuration (`app/core/config.py`)
  - existing dependencies (`requirements.txt`)
- **Never assume a component does not exist without checking.**

---

## 4. External Data Rules

### Strict Prohibition Against Data Fabrication
**Never fabricate:**
- API responses
- provider data
- coordinates (lat/long)
- weather values
- ocean values (wave height, swell, currents, SST)
- warnings or alerts
- Potential Fishing Zone (PFZ) advisories
- confidence scores
- timestamps
- source metadata

### Coordinate Validation Rules
- Geographical coordinates must always be validated and bounded:
  - Latitude must be constrained to `[-90.0, 90.0]`.
  - Longitude must be constrained to `[-180.0, 180.0]`.
- Use Pydantic `Field(ge=..., le=...)` or FastAPI `Query(ge=..., le=...)` constraints where applicable.
- **Do not compare floating-point coordinates for exact equality** due to floating-point precision differences and minor GPS drift.
- Use the existing coordinate quantization/cache helper (`quantize_coordinates` in `app/core/cache.py`) where coordinate-based cache keys are required.

### Integration Guidelines
- External sources must be researched before integration.
- For each external provider document:
  - official source name and operating agency
  - endpoint URL(s)
  - authentication mechanism
  - request format and parameters
  - response format and schema
  - geographic coverage and boundaries
  - rate limits and quotas (if known)
  - licensing and usage restrictions (e.g., CC BY 4.0, institutional MoUs)
  - reliability limitations, operational maintenance windows, and failure modes
- **Do not treat an undocumented endpoint as an officially supported production API without explicitly documenting that limitation.**

---

## 5. Data Semantics

VARUNA operational systems must unambiguously distinguish between different categories of data using the `DataType` enum (`app/schemas/provenance.py`):
- **`DataType.OBSERVATION` (`"observation"`)**: Measured by physical instruments (in-situ buoys, coastal weather stations, ship reports).
- **`DataType.FORECAST` (`"forecast"`)**: Output of numerical weather/ocean models (e.g., ECMWF, GFS, MFWAM) predicting future or current states.
- **`DataType.ADVISORY` (`"advisory"`)**: Official bulletins issued by authorized forecasters/agencies (e.g., IMD Port Warnings, Fishermen Warnings, INCOIS PFZ).
- **`DataType.MODEL_PREDICTION` (`"model_prediction"`)**: Algorithmic outputs generated by machine learning or statistical models.
- **`DataType.DERIVED_INSIGHT` (`"derived_insight"`)**: Value calculated by VARUNA from one or more primary data sources (e.g., navigation risk score).
- **`DataType.STATIC_REFERENCE` (`"static_reference"`)**: Baselines, geographic polygons, bathymetry, or administrative boundaries.

### Rules of Semantics
- **Do not label forecast data as real-time observation.**
- **Do not label VARUNA-derived intelligence as official government data.**
- **Official provider data and VARUNA-derived data must remain distinguishable in payloads, schemas, and user interfaces.**

---

## 6. Provenance

Externally sourced and internally transformed values must retain appropriate provenance.

Where applicable, data models track:
- `source`: Identifier of the origin authority (e.g., `"open-meteo"`, `"imd"`, `"incois"`, `"varuna"`).
- `data_type`: Explicit semantics from `DataType` enum (`observation`, `forecast`, `advisory`, `model_prediction`, `derived_insight`, `static_reference`). Use `DataType.DERIVED_INSIGHT` to identify VARUNA-derived intelligence.
- `observed_at`: UTC timestamp of physical sensor or satellite measurement (if provided by source).
- `retrieved_at`: UTC timestamp when VARUNA obtained the value from the upstream provider.
- `valid_at`: UTC timestamp for point-in-time measurements or forecast points (e.g., in `MarineMeasurement` and `ProvenanceMetadata`).
- `valid_from` / `valid_until`: UTC timestamps defining the operational validity window for time-windowed advisories and bulletins (e.g., in `PfzAdvisory` and `MarineWarning`). **Do NOT require every data record to have `valid_from` and `valid_until`**; point-in-time data uses `valid_at`.
- `unit`: Physical measurement unit (e.g., `"m"`, `"m/s"`, `"°C"`), tracked at the measurement/domain-model level (e.g., `MarineMeasurement.unit`), not inside `ProvenanceMetadata`.
- `quality` / `confidence`: Authoritative provider confidence indicator (if provided by upstream, else `None`/`null`).

### Confidence and Derivation Rules
- **Never invent confidence values.**
- **If the upstream source does not provide confidence, use `None`/`null` rather than fabricating a percentage or score.**
- Do not add an `is_derived` field to `ProvenanceMetadata` because it does not exist in the current model; use `data_type=DataType.DERIVED_INSIGHT` instead.

---

## 7. Authentication and Authorization

### Firebase Authentication is the Single Authority
- The backend verifies Firebase ID tokens via the Firebase Admin SDK (`verify_id_token()`).
- Tokens are passed via the standard HTTP header: `Authorization: Bearer <token>`.
- The backend does not issue tokens, store user passwords, or implement custom token algorithms.

### Backend Responsibilities
- Verify Firebase ID tokens statelessly.
- Establish `AuthenticatedIdentity` containing verified claims (`uid`, `email`, `phone_number`).
- Resolve application-level authorization profile (`UserProfile` from Firestore `users/{uid}`).
- Enforce Role-Based Access Control (RBAC) across routes (`FISHERMAN`, `OPERATOR`, `ADMIN`).
- Protect privileged operations and resources using dependency factories (`require_roles(...)`).

### Security Constraints
- **Do not create a second custom authentication system unless explicitly approved.**
- **Do not store passwords or manage password hashes.**
- **Do not create self-service role or status escalation.** Clients can never set `role`, `status`, or administrative fields.
- **Never expose credentials, tokens, private keys, or secret environment values in responses or logs.**
- Maintain strict separation between `401 Unauthorized` (authentication failed/missing/expired) and `403 Forbidden` (authenticated, but lacking required permissions, profile missing, or account suspended).

---

## 8. Secrets

### Absolute Prohibitions
**Never:**
- print secrets to console or logs
- commit `.env` or any `.env.*` files
- commit service-account credentials (`*.json`)
- hardcode API keys or institutional tokens
- hardcode Firebase private keys
- include secrets in logs, metrics, or traces
- expose secrets or credential paths in error responses

### Secrets Management
- `.env` is strictly local and ignored by version control.
- Credentials must be read via environment variables defined in `app/core/config.py` using `pydantic-settings`.
- Dedicated secrets directories (e.g., `VARUNA secrets/`) must remain outside the repository root.

---

## 9. Testing

### Offline Test Invariant
- **All tests must be hermetic and must run completely offline without external network dependencies or live cloud credentials.**
- External HTTP calls must be mocked (e.g., using `respx` or `unittest.mock.AsyncMock`).
- Firestore and Firebase cloud dependencies must be mocked or isolated.
- **Do not make the test suite depend on internet availability or live cloud services.**

### Test Suite Standards
- All functional changes require automated tests.
- Tests are executed with `pytest` and `anyio` (`@pytest.mark.anyio`).
- Tests utilize mock adapters, simulated client responses, or local fixtures.
- Hermetic isolation between tests is guaranteed by `tests/conftest.py`, which resets in-memory caches, dependency overrides, and passive health trackers before and after each test.

### Pre-Completion Checklist
Before declaring any task complete:
- run relevant targeted test files
- run the complete backend suite (`python -m pytest tests/ -q`)
- verify failure cases and edge conditions
- verify authentication and authorization rules (both 401 and 403 paths) where relevant
- verify malformed external data and upstream timeout handling where relevant

### Integrity Rules
- **Do not claim tests pass unless they were actually executed.**
- **Never remove or weaken a test merely to make a change pass.**
- If a test fails due to intentional business logic changes, update the test assertion and explain the rationale in the review diff.

---

## 10. API Design

### Response Envelope (`ApiResponse[T]`)
All API endpoints return the standardized envelope defined in `app/schemas/response.py`:
```json
{
  "success": true,
  "data": { ... },
  "message": "Descriptive success message"
}
```
Application exception handlers in `app/main.py` preserve this response envelope for errors where applicable:
- `HTTPException`: `{"success": false, "data": null, "message": exc.detail}`
- `RequestValidationError` (422): `{"success": false, "data": null, "message": "Request validation failed", "errors": [...]}`
- Unhandled `Exception` (500): `{"success": false, "data": null, "message": "Internal server error"}` without leaking tracebacks.
Do not invent additional envelope fields.

### Contract Specifications
Before implementing a new endpoint, explicitly define:
- HTTP method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`)
- Path under `/api/v1/`
- Authentication requirements (public vs. authenticated)
- Authorization requirements (allowed roles: `FISHERMAN`, `OPERATOR`, `ADMIN`)
- Request schema (query parameters, path parameters, request body) with bounds
- Response schema wrapped in `ApiResponse[T]`
- Error status codes and error payload format
- Caching behavior (TTL, cache key, `X-Cache` response header)
- Provenance behavior (metadata tracking)

### Consistency
- Follow REST conventions and FastAPI dependency injection idioms.
- Use explicit Pydantic response models for OpenAPI documentation generation.
- Do not silently break existing API contracts.
- Avoid unnecessary endpoint duplication.

---

## 11. Caching

### Current Implementation
- In-memory caching uses `app/core/cache.py` (`InMemoryTTLCache`).
- Features of `InMemoryTTLCache`:
  - Bounded capacity (`max_size`) to prevent unbounded memory growth.
  - Monotonic loop-time TTL expiration (`asyncio.get_running_loop().time()`) to prevent clock-shift anomalies.
  - Least-Recently-Used (LRU) eviction when capacity is reached.
  - `InMemoryTTLCache` does **not** expose cumulative hit/miss/eviction counters.
- **ServiceResult Integration**:
  - `app/services/base.py` provides the generic immutable container `ServiceResult[T]`.
  - Services return `ServiceResult(data=..., cache_hit=bool)` rather than raw domain models.
  - Routes unwrap `result.data` for the response body and use `result.cache_hit` to populate the `X-Cache: HIT | MISS` response header.
  - Do not invent additional `ServiceResult` fields.

### Application Cache Singletons
- `marine_conditions_cache`: 15-minute TTL (`900.0s`), `max_size=1000`.
- `marine_warnings_cache`: 5-minute TTL (`300.0s`), `max_size=20`.
- `pfz_advisories_cache`: 1-hour TTL (`3600.0s`), `max_size=200`.

### Integrity Rules
- **Never represent cached data as newly observed real-time data.**
- Document what is cached, the cache key structure, and the TTL.
- **Do not introduce stale fallback behavior without explicit approval.**

---

## 12. Error Handling

### Health Endpoint Invariant
- **`/api/v1/health` must not perform live outbound HTTP requests or live Firestore/network probes.**
- Health status is evaluated strictly passively using `ProviderHealthTracker` instances (`open_meteo_health_tracker`, `imd_health_tracker`) and Firebase initialization state (`firebase_manager.is_initialized`).
- Do not introduce active dependency probes or live outbound pings without explicit architectural approval.

### Provider Error Handling & Exception Hierarchy
External provider failures must not be hidden or swallowed. Use the actual provider exception hierarchy in `app/providers/marine/base.py`:
- `MarineProviderError(Exception)`: Base exception for marine provider failures.
- `MarineProviderTimeoutError(MarineProviderError)`: Raised on network or read timeout (mapped to `HTTP 502 Bad Gateway`).
- `MarineProviderResponseError(MarineProviderError)`: Raised on non-2xx status or malformed upstream payload (mapped to `HTTP 502 Bad Gateway`).
- `MarineProviderConfigurationError(MarineProviderError)`: Raised when required provider credentials or endpoints are not configured (mapped to `HTTP 503 Service Unavailable`).

### Error Handling Rules
- **Do not swallow exceptions silently.** Log unexpected errors with traceback using `logger.error(..., exc_info=True)`.
- **Do not return fabricated fallback data on provider failure.**
- **Do not convert provider failure into fake success.** Return appropriate gateway status codes (`502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout`).
- **Do not hide authentication failures.** Return `401 Unauthorized` or `403 Forbidden` with informative, non-leaking messages.
- **Do not leak internal stack traces, connection strings, or system paths to API clients.**

---

## 13. Database / Firestore

### Persistence Scope
- Google Cloud Firestore is the persistent document store for VARUNA-owned entities (`users/{uid}`) and normalized advisory caches (e.g., `pfz_advisories/{id}`).
- Firestore is **not** an unlimited raw ocean-data warehouse. Time-series oceanographic grids must not be dumped into Firestore without aggregation or lifecycle retention policies.

### Access Patterns
- All Firestore access must remain behind repository abstractions (`app/repositories/`).
- Routes and services must never directly manipulate Firestore collections or clients.
- Do not introduce unbounded queries. Always apply limits, indexed filters, and pagination where appropriate.
- Schema changes to stored documents must be intentional, backwards-compatible, and backed by Pydantic models.

---

## 14. Security

### Security Review Areas
Security-sensitive changes require heightened diligence:
- Authentication & Firebase token validation (`app/core/security.py`)
- Authorization & RBAC checks ([`app/api/deps.py`](file:///D:/VARUNA%20Project/Project-VARUNA-backend/app/api/deps.py))
- Input validation and sanitization via Pydantic (`app/schemas/`)
- Firestore rule compatibility and query isolation
- Outbound HTTP requests (SSRF prevention, bounded timeouts, restricted target domains)
- API key and token management
- File system access and upload processing
- Structured logging (ensuring no PII or credentials are logged)
- Error responses (preventing information disclosure)
- Dependency additions and version pins in `requirements.txt`

### Rule
**Never bypass security controls to make a test or integration work.**

---

## 15. Code Quality

### Preferred Practices
- Small, focused, single-purpose functions and classes
- Explicit, meaningful variable and function names
- Strong type annotations across all function signatures
- Predictable, linear control flow
- Strict separation of concerns (Route → Service → Provider / Repository)
- Minimal external third-party dependencies
- Reusable abstractions based on existing patterns

### Anti-Patterns to Avoid
- Speculative abstractions and premature optimization
- Monolithic files with mixed responsibilities
- Duplicate utility functions
- Dead code or commented-out blocks
- Unnecessary mass refactoring
- Unrelated formatting or whitespace changes

---

## 16. AI Agent Rules

AI agents are implementation assistants, not architecture owners.

### Mandatory Workflow
Agents must:
1. **Inspect first**: Read existing code, tests, and configuration before writing anything.
2. **Explain proposed changes**: Articulate the purpose and mechanism clearly.
3. **Identify files to change**: List target files before editing.
4. **Wait for approval**: Obtain human approval for non-trivial architectural changes.
5. **Implement only approved scope**: Stay strictly within requested boundaries.
6. **Run tests**: Execute the test suite locally to confirm behavior.
7. **Inspect the resulting diff**: Run `git diff` to verify only intended lines changed.
8. **Report exactly what changed**: Provide an accurate summary of modifications.

### Prohibitions
Agents must not:
- invent requirements or specifications
- invent external provider behavior or undocumented schemas
- fabricate data under any circumstances
- silently alter established architecture or conventions
- touch or modify unrelated files
- execute destructive Git operations (`git reset --hard`, `git clean -fd`, deleting worktrees without review)
- push commits to remote repositories without explicit instruction

---

## 17. Commit Rules

### Commit Quality
- Each commit must represent one coherent, logical change.
- Use clear conventional commit messages (e.g., `feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- Stage only intended files. Never use `git add .` or `git add -A` blindly.
- Verify tests pass before committing.

### Pre-Commit Checks
Before committing:
1. Inspect `git diff` to confirm exact changes.
2. Inspect `git status` to ensure untracked files are expected.
3. Verify no secrets, credentials, or `.env` files are staged.
4. Verify no cache artifacts (`__pycache__`, `.pytest_cache`) are tracked.

**Pushes to remote repositories require explicit human approval.**

---

## 18. Documentation

- When behavior, endpoints, or architecture change, update the relevant documentation (`README.md`, schema descriptions, docstrings).
- Document external provider assumptions, known quirks, and operational caveats.
- Document system limitations and constraints transparently.
- **Never claim capabilities that the implementation does not actually support.**

---

## 19. Definition of Done

A backend task is **NOT** complete merely because code was written.

### Definition of Done Checklist
```
[ ] UNDERSTAND: Problem and existing code thoroughly examined
[ ] PLAN: Approach outlined and validated against architectural rules
[ ] IMPLEMENT: Code written following code quality and layer separation
[ ] TEST: Unit and integration tests written and passing
[ ] VERIFY: Test suite executed with 100% pass rate
[ ] DIFF REVIEW: Git diff verified for zero unintended modifications
[ ] DOCUMENT: Documentation, docstrings, or schemas updated
[ ] HUMAN APPROVAL: Non-trivial changes reviewed and approved
[ ] COMMIT: Clean conventional commit created (no push without approval)
```

For external data integrations, additionally verify:
- Real provider behavior researched and verified
- Authentication mechanisms handled securely
- Upstream failure, timeout, and degradation scenarios tested
- Provenance metadata attached to all outputs
- Licensing and attribution requirements satisfied
- Exact response schema enforced with Pydantic validation

---

## 20. Conflict Resolution

If an AI agent or developer identifies that a proposed implementation conflicts with these rules:

**STOP.**

Do not silently bypass this contract. Provide an explicit explanation detailing:
1. **The specific conflict**: Which rule or architectural boundary is affected.
2. **Why the change is proposed**: The technical or operational requirement driving it.
3. **Alternatives**: Alternative approaches that comply with current rules.
4. **The smallest safe implementation**: The minimal path forward that preserves system safety and integrity.

---

> **IMPORTANT**: This document is an engineering guardrail to ensure code quality, operational safety, and architectural consistency. It is not permission for autonomous, unchecked execution.
