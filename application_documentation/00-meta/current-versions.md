| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.12.0 |
| **Last Updated** | 2026-12-28 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Current guide |

# Current Technology Versions

---

> **Documentation reference** for repository-pinned and lockfile-resolved dependency versions. Source manifests and lockfiles are authoritative; this is not a claim about the latest upstream releases.
>
> All documentation should reference this file instead of hardcoding version numbers.
>
> When updating dependencies, update the source file first, then sync this document.

---

## Development Toolchain

*Source: `.mise.toml`*

| Tool | Version | Notes |
|------|---------|-------|
| Java | `temurin-25` | Temurin distribution, JVM toolchain |
| Bun | `1.4.2` | Frontend package manager & runtime |
| Python | `3.14` (mise); `>=3.14` (worker) | Extraction/enrichment and indexing; migrations run through Flyway |
| Docker Compose | `latest` | Container orchestration |

---

## Backend Stack (Kotlin/JVM)

*Source: `gradle/libs.versions.toml`*

### Core Framework

| Library | Version | Purpose |
|---------|---------|---------|
| Kotlin | `2.5.0` | Language version |
| Ktor | `3.6.3` | HTTP server & client framework |
| Exposed | `1.6.2` | SQL ORM (DSL-based) |
| Koin | `4.2.2` | Dependency injection |

### Kotlinx Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| Coroutines | `1.11.0` | Async programming |
| DateTime | `0.9.0` | Cross-platform date/time (TRACK-142; Instant already on `kotlin.time`) |
| Serialization JSON | `1.13.0` | JSON serialization |

### Database & Infrastructure

| Library | Version | Purpose |
|---------|---------|---------|
| PostgreSQL Driver | `42.7.15` | JDBC driver (CVE-2026-54291 fix) |
| HikariCP | `7.1.0` | Connection pooling |
| Logback | `1.6.10` | Logging framework |
| Logstash Encoder | `9.0` | JSON log formatting |
| Commons CSV | `1.14.1` | CSV parsing |
| dotenv-kotlin | `6.6.0` | Environment variable loading |

### Security & Auth

| Library | Version | Purpose |
|---------|---------|---------|
| JWT (Auth0) | `4.6.2` | JWT token handling |
| Google Auth | `1.61.0` | OAuth2 (future SSO) |
| password4j | `1.8.4` | argon2id password hashing (TRACK-114) |

### Build & Packaging

| Library | Version | Purpose |
|---------|---------|---------|
| Shadow Plugin | `9.6.1` | Fat JAR packaging |
| Micrometer | `1.18.1` | Metrics & monitoring |

### Testing

| Library | Version | Purpose |
|---------|---------|---------|
| MockK | `1.14.13` | Kotlin mocking framework |
| AndroidX Test (core/runner) | `1.7.0` | Rasika Android instrumentation (TRACK-140 N01) |
| AndroidX Test JUnit | `1.3.0` | `androidx.test.ext:junit` for `RasikaJourneyTest` |

---

## Frontend Stack (React/TypeScript)

*Source: `modules/frontend/sangita-admin-web/package.json`*

### Core Framework

| Library | Version | Purpose |
|---------|---------|---------|
| React | `19.3.1` | UI framework |
| TypeScript | `6.0.x` | Type-safe JavaScript (TypeScript 7 deferred — no programmatic API until 7.1) |
| Vite | `8.4.4` | Build tool & dev server (Rolldown bundler) |

### Styling & UI

| Library | Version | Purpose |
|---------|---------|---------|
| Tailwind CSS | `4.3.5` | Utility-first CSS |

### Routing & State

| Library | Version | Purpose |
|---------|---------|---------|
| React Router | `7.18.8` | Client-side routing |
| TanStack Query | `5.108.9` | Data fetching & caching |

### Development & Testing

| Library | Version | Purpose |
|---------|---------|---------|
| ESLint | `10.17.0` | Code linting (via `bun run`; needs Bun runtime). `eslint-plugin-react-hooks` pinned **7.0.1** — 7.1.1's `react-hooks/immutability` still errors on BulkImport/CuratorReview (TRACK-135 loading-loop). |
| Vitest | `5.1.2` | Unit testing |
| Playwright | `1.66.1` | E2E testing |

---

## Python Tools

### Extraction Worker (`tools/krithi-extract-enrich-worker`)

*Source: `tools/krithi-extract-enrich-worker/pyproject.toml` · Lock: `uv.lock`*

#### Core Libraries

| Library | Version | Purpose |
|---------|---------|---------|
| PyMuPDF | `2.3` | Primary PDF text extraction |
| pdfplumber | `0.11.11` | Tabular PDF extraction fallback |
| pytesseract | `0.3.13` | Tesseract OCR wrapper |
| indic-transliteration | `2.3.117` | Script conversion (Devanagari ↔ Tamil/Telugu/etc.). Floor `>=2.3.0,<2.5` — 2.5+ ships only manylinux x86_64 wheels |
| Pydantic | `2.14.4` | Schema validation |
| Pydantic Settings | `2.16.4` | Environment-based config validation |
| psycopg | `3.3.10` | PostgreSQL driver (async-capable) |
| google-genai | `>=2.0.0` (resolved `3.12.0`, extra `httpx`) | Unified Gemini SDK. 3.0 defaults to httpx2 and Developer API `v1`; the worker passes an httpx client and `api_version="v1beta"` so respx stubs and existing model routes stay in place (TRACK-124) |
| RapidFuzz | `4.0.1` | Fast fuzzy matching |
| HTTPX | `0.29.0` | Async HTTP client |
| BeautifulSoup4 | `4.15.0` | HTML parsing |
| structlog | `26.1.0` | Structured JSON logging |
| Click | `8.5.1` | CLI framework |

#### Development & Testing

| Library | Version | Purpose |
|---------|---------|---------|
| pytest | `9.2.0` | Test framework |
| Ruff | `0.17.8` | Linter & formatter |
| mypy | `2.5.0` | Static type checker |

### Migration Tool

| Component | Version | Notes |
|---------|---------|---------|
| Flyway Community | `13.15.0` | Single migration engine ([ADR-013](../02-architecture/decisions/ADR-013-db-migration-with-flyway.md)). Make/dev/CI via `flyway/flyway:13.15.0-alpine`; Kotlin Testcontainers via the Flyway JVM API. Pinned in `gradle/libs.versions.toml` (`flyway`), `compose.yaml`, CI, and the worker integration `FLYWAY_IMAGE`. |

Migrations are standardized on **Flyway Community** ([ADR-013](../02-architecture/decisions/ADR-013-db-migration-with-flyway.md)). The previous Python tool (`tools/db-migrate`, psycopg `>=3.1`) is superseded and archived (`archive/tools/db-migrate/`, TRACK-110).

### Test & CI Substrate

| Component | Version | Notes |
|---------|---------|---------|
| Testcontainers | `2.0.5` | `org.testcontainers:testcontainers-postgresql` (artifact renamed in 2.x; `PostgreSQLContainer` now in `org.testcontainers.postgresql`, no self-type generic). Integration tests self-provision `pgvector/pgvector:pg18` (TRACK-108). Pinned in `gradle/libs.versions.toml` (`testcontainers`). TRACK-123. |
| GitHub Actions CI | — | `.github/workflows/ci.yml` (TRACK-111): backend unit/integration, Flyway migrate+validate, frontend typecheck+build, worker pytest. Blocking, PR-triggered (D7/D8). |

Shared integration-test infrastructure (`IntegrationTestBase`, `SangitaPostgres`, `TestDatabase`, `TestFixtures`) lives in the **`:modules:backend:test-support`** module (TRACK-111, D11), consumed by both the `api` and `dal` test classpaths.

---

## Mobile Stack (Kotlin Multiplatform)

*Source: `gradle/libs.versions.toml`*

| Library | Version | Purpose |
|---------|---------|---------|
| Kotlin | `2.5.0` | Shared with backend |
| Compose Multiplatform | `1.13.0` | Cross-platform UI (material3 `1.13.0`, Jetpack Material3 1.5.0; icons-extended frozen `1.7.3`; iosX64 dropped by CMP 1.11+; **compileSdk 37.1** required by CMP 1.13) |
| JetBrains Lifecycle (KMP) | `2.11.0` | `lifecycle-runtime-compose` / `lifecycle-viewmodel-compose` companion to CMP 1.13 (TRACK-138) |
| JetBrains Navigation Event (KMP) | `1.1.0` | `navigationevent-compose` companion to CMP 1.13; `NavigationEventHandler` replaces deprecated Compose `BackHandler` (TRACK-142) |
| Android Gradle Plugin | `9.5.3` | Android build (Gradle wrapper `9.7.1`, which meets AGP 9.5's Gradle 9.6.0 floor; Android Studio Rabbit 2 / 2026.2.2 or newer) |
| activity-compose | `1.13.1` | Android Compose activity host |
| core-ktx | `1.20.0` | AndroidX Core KTX |
| Ktor Client | `3.6.3` | HTTP client |

---

## Cloud & External Services

*Source: `gradle/libs.versions.toml`*

| Library | Version | Purpose |
|---------|---------|---------|
| Google Auth | `1.61.0` | SSO integration (future) |

---

## Database

| Component | Version | Notes |
|-----------|---------|-------|
| PostgreSQL | `18` (pgvector image) | Docker image: `pgvector/pgvector:pg18` (`compose.yaml`, Testcontainers, CI Flyway job). Ships PostgreSQL 18 plus the `vector` extension required by V58. |

---

## Version History

| Date | Change |
|------|--------|
| 2026-12-20 | Dependency refresh: Ktor 3.6.2→3.6.3, Exposed 1.6.1→1.6.2, Logback 1.6.8→1.6.10, Micrometer 1.18.0→1.18.1, activity-compose 1.13.0→1.13.1, core-ktx 1.19.1→1.20.0, dotenv-kotlin 6.5.1→6.6.0, Google Auth 1.59.0→1.61.0, kotlinx-datetime 0.8.0→0.9.0, Flyway 13.13.0→13.15.0 (catalog + Compose + CI + worker `FLYWAY_IMAGE`). Frontend: Vite 8.4.1→8.4.4, Playwright 1.65.2→1.66.1, TanStack Query 5.108.5→5.108.9, React Router 7.18.7→7.18.8, ESLint 10.16.0→10.17.0, typescript-eslint 8.74.0→8.76.0, PostCSS 8.5.34→8.5.35, @testing-library/user-event 14.6.14→14.6.15, @types/node 26.6.11→26.6.12, @types/react 19.3.3→19.3.4. Worker lock: PyMuPDF 2.2→2.3 (`pymupdf-layout` and `pymupdf4llm` followed to 2.3), google-genai 3.7.0→3.12.0, rapidfuzz 3.14.7→4.0.1, psycopg 3.3.9→3.3.10, ruff 0.17.6→0.17.8, mypy 2.4.1→2.5.0, indic-transliteration 2.3.108→2.3.117. indic-transliteration 2.7.4 is held: 2.5+ ships only manylinux x86_64 wheels, so the floor is now `>=2.3.0,<2.5`. Still held: TypeScript 7, jsdom 30.0.1, eslint-plugin-react-hooks 7.0.1. |
| 2026-12-06 | Dependency refresh: Kotlin 2.4.21→2.5.0, Compose Multiplatform 1.12.2→1.13.0 (material3 1.9.0→1.13.0; Android compileSdk 37→37.1 on the app and presentation modules), Google Auth 1.58.0→1.59.0, MockK 1.14.12→1.14.13. Frontend: Vite 8.4.0→8.4.1, Playwright 1.65.1→1.65.2, TanStack Query 5.108.4→5.108.5, @vitejs/plugin-react 6.3.0→6.3.1, autoprefixer 10.7.0→10.7.1, @testing-library/user-event 14.6.13→14.6.14, ESLint 10.15.0→10.16.0, globals 17.14.0→17.15.0. Worker lock: indic-transliteration 2.3.83→2.3.108, pydantic-settings 2.16.3→2.16.4, rapidfuzz 3.14.6→3.14.7, google-genai 3.6.1→3.7.0. Floors in `pyproject.toml` were unchanged. Still held: TypeScript 7, jsdom 30.0.1, eslint-plugin-react-hooks 7.0.1. |
| 2026-11-27 | Dependency refresh: AGP 9.5.2→9.5.3, Ktor 3.6.1→3.6.2 (catalog pin, 26 entries). Frontend: Vite 8.3.8→8.4.0, Vitest 5.1.1→5.1.2, React Router 7.18.6→7.18.7, PostCSS 8.5.33→8.5.34, @types/node 26.6.6→26.6.11, @types/react 19.3.0→19.3.3. Worker lock: indic-transliteration 2.3.82→2.3.83, httpx 0.28.1→0.29.0, PyMuPDF 2.1→2.2 (`pymupdf-layout` and `pymupdf4llm` followed to 2.2). Floors in `pyproject.toml` were unchanged. Vitest 5.1.2 guards the `channel.unref` call that failed under Bun; the `pool: 'threads'` override is retained but no longer required. Still held: TypeScript 7, jsdom 30.0.1, eslint-plugin-react-hooks 7.0.1. |
| 2026-11-25 | Removed the JetBrains Space Compose repository (`maven.pkg.jetbrains.space`) from `settings.gradle.kts` and `tools/check-library-versions.py`: the host stopped resolving, which failed Gradle plugin resolution in CI. Stable Compose artifacts resolve from the remaining repositories. |
| 2026-11-24 | Dependency refresh: AGP 9.5.1→9.5.2, Logback 1.6.6→1.6.8, PG JDBC 42.7.14→42.7.15, Micrometer 1.17.2→1.18.0, Google Auth 1.57.0→1.58.0, Flyway 13.12.2→13.13.0 (catalog + Compose + CI + worker `FLYWAY_IMAGE`). Frontend: React Router 7.18.6, TanStack Query 5.108.4, Playwright 1.65.1, Vitest 5.1.1, ESLint 10.15.0, typescript-eslint 8.74.0, autoprefixer 10.7.0, PostCSS 8.5.33, @testing-library/user-event 14.6.13, eslint-plugin-react-refresh 0.5.8, @testing-library/jest-dom 7.0.1→8.0.0. Worker: pdfplumber 0.11.11, pydantic 2.14.4, pydantic-settings 2.16.3, ruff 0.17.6, google-genai 3.6.1. Vitest runs with `pool: 'threads'` (Bun IPC has no `channel.unref`, which the 5.1.1 forks pool needs). Still held: TypeScript 7, jsdom 30.0.1, eslint-plugin-react-hooks 7.0.1. |
| 2026-11-13 | Dependency refresh: AGP 9.4.1→9.5.1 (Studio Rabbit 2 / 2026.2.2; wrapper stays 9.7.1), Ktor 3.6.1, Exposed 1.6.1, Logback 1.6.6, MockK 1.14.12, serialization 1.12.0→1.13.0, Google Auth 1.57.0, Flyway 13.12.2 (catalog + Compose + CI + worker `FLYWAY_IMAGE`). AWS SDK removed from the catalog: `aws-s3` was declared and never added to a classpath. Frontend: Vite 8.3.8, Vitest 5.1.0, ESLint 10.14.0, Tailwind 4.3.5, React Router 7.18.5, TanStack Query 5.107.1, Playwright 1.65.0, plus in-range patches. Worker: PyMuPDF 2.1, google-genai 3.3.0 (httpx transport, Developer API `v1beta`), pydantic 2.14.3, pydantic-settings 2.16.2, psycopg 3.3.9, pytest 9.2.0, ruff 0.17.5. Still held: TypeScript 7, jsdom 30.0.1, eslint-plugin-react-hooks 7.0.1. |
| 2026-10-24 | Dependency refresh: Kotlin 2.4.21, CMP 1.12.2, Exposed 1.6.0, serialization 1.12.0, Flyway 13.11.1 (catalog + Compose/CI/worker image), PG JDBC 42.7.14, Logback 1.6.5, java-jwt 4.6.2, Micrometer 1.17.2, AWS SDK 2.57.3, Google Auth 1.54.0; frontend React 19.3.1, Vite 8.3.5 (clears dev-server advisories), Vitest 5.0.5, TanStack Query 5.104.5, Playwright 1.64.1, ESLint 10.13.0 (`bun audit` clean); worker PyMuPDF 1.28.2→2.0, google-genai 2.33.0, pydantic 2.14.1, ruff 0.17.2. Held back: TypeScript 7 (typescript-eslint rejects it), jsdom 30.1.x (breaks Vitest workers), eslint-plugin-react-hooks 7.1.1 (8 `immutability` lint errors). |
| 2026-09-20 | TRACK-142 Batch 4: AGP 9.4.0→9.4.1, Ktor 3.5.2→3.6.0 (`receiveNullable` → `receive<T?>()`), AWS SDK 2.54.15→2.55.1, Flyway 13.5.0→13.7.0 (catalog + Compose/CI/worker image), Vite 8.2.2→8.3.0, Vitest 5.0.0→5.0.1, React Router 7.18.4, TanStack Query 5.103.1, ESLint 10.11.0, plus frontend patch/minor and worker psycopg 3.3.6 / google-genai 2.24.0 / Ruff 0.16.8. jsdom stays **30.0.1** — 30.1.0 fails Vitest 5.0.1 worker startup (`addEventListener` EventTarget brand check). TypeScript 7 / CMP 1.13-alpha / serialization 1.12-RC / Gradle 9.8-rc / eslint-plugin-react-hooks 7.1.1 still deferred. |
| 2026-09-09 | TRACK-140: recorded AndroidX Test core/runner `1.7.0` and ext-junit `1.3.0` for Rasika instrumentation. |
| 2026-09-05 | TRACK-138: recorded JetBrains Lifecycle KMP `2.11.0` (CMP 1.12 companion) for Rasika mobile. |
| 2026-08-29 | Bun 1.3.7→1.4.0 (mise pin, CI `oven-sh/setup-bun` + fallback installer, monorepo-orchestration skill). Frontend `bun install` + typecheck + build green on 1.4.0. |
| 2026-07-10 | TRACK-122 (Batch 3a): Kotlin 2.3.0→2.4.0, Compose Multiplatform 1.10.0→1.11.1. CMP 1.11 fallout: `compose.*` plugin accessors deprecated → explicit catalog deps (material3 on its own `1.9.0` train, icons-extended frozen `1.7.3`); iosX64 no longer published by CMP → target dropped from `:shared:presentation`; `-Xexplicit-backing-fields` now in-language (flag removed); Kotlin/Native `sourceInfoType=none`→`noop`. Backend + KMP builds and full test suites green. |
| 2026-07-10 | TRACK-124 (Batch 3c): google-genai floor >=1.0.0→>=2.0.0 (resolved 1.34.0→2.9.0); 2.0 breaking changes confined to the Interactions API, worker call sites untouched; 144 worker tests green incl. HTTP-stubbed SDK round-trips. |
| 2026-07-10 | TRACK-123 (Batch 3b): Testcontainers 1.21.4→2.0.5 — artifact renamed to `org.testcontainers:testcontainers-postgresql`, `PostgreSQLContainer` moved to `org.testcontainers.postgresql` and lost its self-type generic; full backend + DAL integration suites green. |
| 2026-07-08 | TRACK-121 (frontend major toolchain): TypeScript 5.9→6.0, ESLint 9.39.2→10.6.0 (+ typescript-eslint 8.63.0, @eslint/js 10.0.1, eslint-plugin-react-refresh 0.5.3), Vite 7.3.1→8.1.3 (Rolldown), @vitejs/plugin-react 5→6.0.3, Vitest 4.1.9→4.1.10. Vitest 5 deferred (beta). Added `bunfig.toml` (`[run] bun = true`) — ESLint 10 / Vite 8 need `util.styleText`, absent in the box's EOL Node 21, so `bun run` scripts execute under Bun; direct calls use `bunx --bun`. |
| 2026-06-24 | TRACK-120 (Batch 1 safe upgrades): PostgreSQL JDBC 42.7.10→42.7.11 (CVE-2026-42198), Ktor 3.4.0→3.5.0, Koin 4.1.1→4.2.1, Logback 1.5.32→1.5.34, Flyway 12.8.1→12.9.0, React 19.2.4→19.2.7, TanStack Query 5.90.21→5.101.1, Tailwind 4.2.1→4.3.1, React Router 7.13.1→7.18.0, Vitest 4.0.18→4.1.9, Playwright 1.40.0→1.61.1, pydantic 2.12.5→2.13.4, psycopg 3.3.2→3.3.4, PyMuPDF 1.27.1→1.27.2.3 |
| 2026-06-06 | TRACK-106 re-sync: Bun 1.3.6→1.3.7, Python version pin corrected to 3.11+ (mise.toml), Last Updated synced |
| 2026-03-10 | Added Python tools section (extraction worker + db-migrate) with resolved versions from uv.lock |
| 2026-03-10 | Dependency updates: PostgreSQL 42.7.10, Logback 1.5.32, Jsoup 1.22.1, Caffeine 3.2.3, Tailwind 4.2.1, React Router 7.13.1, TanStack Query 5.90.21 |
| 2026-03-10 | Synced all versions from source files (gradle/libs.versions.toml, package.json, compose.yaml) |
| 2026-01-30 | Initial auto-generated from source files |

---

## How to Use This File

### In Documentation

Instead of hardcoding versions, reference this file:

```markdown
For current versions, see [Current Versions](./current-versions.md).
```

### Updating Versions

1. Update the source file (`gradle/libs.versions.toml`, `package.json`, or `.mise.toml`)
2. Update this file to match
3. Commit both the source file and the updated `current-versions.md`

To see which direct dependencies have newer stable releases (Gradle catalog, admin-web npm, worker Python), run `make check-library-versions`. It only reports and changes no file. CI requires this file to change in any pull request that edits `gradle/libs.versions.toml`, the admin-web `package.json`, or the worker `pyproject.toml` (`make check-doc-impact`).

---

[Section index](./README.md) · [Documentation home](./../README.md) · [Feature status](./../01-requirements/features/README.md)
