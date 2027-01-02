# Lobetrotter

[![CI](https://img.shields.io/github/actions/workflow/status/gpireda/lobetrotter/ci.yaml?branch=main&style=flat-square)](https://github.com/gpireda/lobetrotter/actions/workflows/ci.yaml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-000020?style=flat-square&logo=expo&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)

Lobetrotter lets you record voice memos in an offline-first Expo client and stores them durably through its NestJS API. Audio is the only supported media type today.

## Technologies used

- **API** — NestJS application structured with ports & adapters around a DDD-modeled core domain, with shared Zod HTTP contracts (`packages/api-schema`).
- **Database** — PostgreSQL via Drizzle ORM.
- **Object storage** — Supabase Storage.
- **Client** — Expo (React Native) app with an offline-first SQLite outbox, upload retries, and a pull-to-refresh media feed.
- **Worker (scaffold)** — Python 3.15 managed with `uv`, with `faststream`, `pyarrow`, and `pydantic` declared; the processing pipeline is not implemented yet.

> **Status:** Active build. API audio ingestion, non-blocking storage uploads, OpenAPI-documented contracts, and isolated PostgreSQL e2e tests are implemented, alongside the offline-first Expo client. The Python worker scaffold (uv-managed package, lint/test CI, and a dev container) is in place, but the processing pipeline and RAG query endpoint are not built yet — see [Known limits & roadmap](#known-limits--roadmap).

## Core functionality

1. **Record and queue on the client** — the Expo client records voice memos, stores pending uploads in an offline-first SQLite outbox, retries failed uploads, and reconciles local items against `GET /v1/media/:id` until `stored: true` before discarding the local file.
2. **Ingest audio from any client** — clients `POST` a multipart audio file plus a title to `POST /v1/media`. The API validates bytes and metadata, persists the record, and accepts the upload asynchronously, tracking durability separately from processing state.
3. **Store bytes without blocking the response** — `POST /v1/media` returns `201` immediately with `stored: false` while the object-storage upload runs in the background. `GET /v1/media/:id` reports `stored` once the upload finishes; failures set `status` to `ERROR` while keeping `stored: false`.
4. **Strict, shared contracts** — every request and response is validated with Zod schemas from `@lobetrotter/api-schema`, which also generate the Scalar OpenAPI docs at `/api`.

Planned stages — transcription/embeddings, RAG queries, and additional media kinds — are tracked under [Known limits & roadmap](#known-limits--roadmap).

## Architecture

### Ingestion architecture

```mermaid
flowchart LR
  Contracts["packages/api-schema<br/>Zod HTTP contracts"]
  Client["apps/client<br/>Expo client<br/>offline-first outbox"]

  subgraph API["apps/api — ports & adapters"]
    direction TB
    subgraph Inbound["Inbound adapter"]
      HTTP[/"MediaController<br/>+ AudioFilePipe"/]
    end
    subgraph App["Application"]
      Svc("MediaService<br/>application service")
    end
    subgraph Domain["Domain (DDD)"]
      Aggregate{{"Media aggregate"}}
      Ports(["Ports<br/>MediaRepository · FileUploader"])
    end
    subgraph Outbound["Outbound adapters"]
      Repo[["DrizzleMediaRepository"]]
      Storage[["SupabaseFileUploader"]]
    end

    HTTP --> Svc
    Svc --> Aggregate
    Svc -. "uses" .-> Ports
    Ports -. "implemented by" .-> Repo
    Ports -. "implemented by" .-> Storage
  end

  DB[("PostgreSQL")]
  Bucket[("Supabase Storage")]

  Contracts -. "validates" .-> HTTP
  Client -. "audio capture" .-> HTTP
  Repo --> DB
  Storage --> Bucket
```

### Planned worker & RAG flow

```mermaid
sequenceDiagram
  autonumber
  participant Client as Client
  participant API as apps/api
  participant Broker as RabbitMQ<br/>topic exchange + queue
  participant Worker as apps/worker
  participant Storage as Supabase Storage
  participant DB as PostgreSQL + pgvector

  Note over API,Broker: Planned media-processing integration (not built yet)
  API->>Broker: publish media domain event<br/>with audio storage reference
  Broker->>Worker: deliver media event<br/>with audio storage reference
  Worker->>Storage: fetch audio via storage reference
  Worker->>Worker: transcribe audio + compute embeddings
  Worker->>Storage: upload embeddings (.parquet)
  Worker->>API: notify processing complete
  API->>Storage: pull embeddings (.parquet)
  API->>DB: persist transcript + embeddings
  API->>DB: update status to DONE (or ERROR)

  Note over Client,DB: Planned RAG endpoint in the existing API: POST /v1/media/query
  Client->>API: POST /v1/media/query
  API->>DB: vector similarity search over embeddings
  API-->>API: generate grounded answer
  API-->>Client: return grounded answer
```

## Key engineering decisions

- **Non-blocking ingestion & explicit durability semantics:** `POST /v1/media` validates audio bytes and metadata, persists the database record, and returns `201` immediately (`stored: false`) while the object-storage upload runs asynchronously. Upload failures transition the record to `ERROR` while keeping `stored: false`, decoupling byte durability (`stored`) from processing state (`status`).
- **Offline-first client sync:** pending recordings survive offline periods and failed uploads locally, and local audio is deleted only after `GET /v1/media/:id` confirms `stored: true`—mirroring the API's asynchronous durability semantics.
- **Strict contract boundaries & zero storage-path leakage:** Internal bucket object paths (`url`) never leave the API. All responses pass through explicit assemblers and `z.strictObject` schemas in `@lobetrotter/api-schema`, which simultaneously power Nest runtime validation, OpenAPI/Scalar docs (`/api`, `/api-json`, `/api-yaml`), and client response parsing.
- **Ports & adapters with a DDD core domain:** The `Media` aggregate, `MediaService` application logic, and domain ports (`MEDIA_REPOSITORY`, `FILE_UPLOADER`) live at the core, isolated from the inbound HTTP adapter (controller, validation pipes) and outbound adapters (Drizzle/PostgreSQL repository, Supabase Storage uploader). This keeps domain tests fast and infrastructure boundaries explicit.
- **Extensible media domain:** The `Media` aggregate carries a typed `type` enum (`AUDIO` today) and a nullable `transcript` field, so later media kinds and processing outputs fit the existing aggregate and API contract without reshaping the ingestion flow. Each new kind still adds its own validator and content-specific processing strategy.
- **Fail-safe e2e database isolation:** `test/e2e/setup.ts` creates and migrates a dedicated `lobetrotter_test` database and refuses to connect if `DATABASE_URL` points elsewhere. All e2e suites stub `FILE_UPLOADER` so tests never hit external storage.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/v1/media` | Multipart upload (`file` + `title`); validates audio type/size and returns `201` immediately with `stored: false` |
| `GET` | `/v1/media` | List media records, newest first |
| `GET` | `/v1/media/:id` | Lookup by UUID (`stored` boolean, never `url`; `400` invalid UUID, `404` not found) |
| `GET` | `/api` | Scalar OpenAPI documentation UI (raw specs at `/api-json` and `/api-yaml`) |

### Example: upload a voice memo

```bash
curl -X POST http://localhost:3000/v1/media \
  -F "file=@memo.m4a;type=audio/mp4" \
  -F "title=Morning idea"
```

`201 Created`:

```json
{
  "id": "5f0c2f7e-8a8d-4b1e-9a2c-3d4e5f6a7b8c",
  "status": "PENDING",
  "type": "AUDIO",
  "createdAt": "2026-12-31T10:00:00.000Z",
  "title": "Morning idea",
  "stored": false
}
```

`stored` becomes `true` once the background upload completes; poll `GET /v1/media/:id` to observe it.

Prefer an editor-based client over cURL? [`docs/http/media.http`](docs/http/media.http) contains ready-to-send upload, list, lookup, and API docs requests for VS Code REST Client, JetBrains HTTP Client, or Neovim (e.g. `rest.nvim` / `kulala.nvim`).

## Monorepo layout

| Path | Role |
| --- | --- |
| `apps/api` | **Core** — NestJS HTTP API, Drizzle ORM, PostgreSQL, Supabase Storage, Scalar OpenAPI docs |
| `packages/api-schema` | **Core** — Shared Zod schemas and inferred TypeScript DTOs |
| `apps/worker` | **Worker (scaffold)** — Python 3.15 managed with `uv`, with `faststream`, `pyarrow`, and `pydantic` declared; the processing pipeline is not implemented yet.
| `apps/client` | **Client** — Expo / React Native app with offline-first capture, upload retries, and stored-state reconciliation |

## Prerequisites

- Node.js 26
- pnpm 12 (`devEngines.packageManager`)
- Docker (for PostgreSQL and the API via Docker Compose)
- Supabase project credentials (for object storage)
- [`uv`](https://docs.astral.sh/uv/) (worker scaffold)

## Quick start

```bash
pnpm install

# Copy env templates and fill in local values (including Supabase credentials)
cp apps/api/.env.example apps/api/.env
cp apps/api/.env.compose.example apps/api/.env.compose

# Start PostgreSQL + API in Docker with hot watch
pnpm compose:up

# Apply database migrations
pnpm api:db:migrate
```

`pnpm install` also installs the lefthook `pre-push` hook (skipped in CI).

Interactive API docs are available at `http://localhost:3000/api` (`http://localhost:3000/api-json` and `/api-yaml` for raw specs). From there you can exercise ingestion directly; the mobile client below is not required.

<details>
<summary>Use the Expo client to record and upload audio</summary>

```bash
cp apps/client/.env.example apps/client/.env
# Set EXPO_PUBLIC_API_URL to a reachable API base URL (e.g. http://<lan-ip>:3000)

pnpm client:dev      # or pnpm client:ios / pnpm client:android
```

The client keeps an offline-first SQLite outbox, retries uploads, and reconciles local items against `GET /v1/media/:id` until `stored: true`. See [`apps/client/README.md`](apps/client/README.md) for details.

</details>

<details>
<summary>Run the worker scaffold</summary>

```bash
pnpm worker:sync
pnpm worker:dev   # prints Hello from worker!
```

</details>

## Testing & CI

CI runs on pushes to `main` and pull requests via path-filtered GitHub Actions workflows (`.github/workflows/ci.yaml`), running API, client, and worker checks and posting step outcomes and coverage tables directly on PRs.


```bash
pnpm --filter @lobetrotter/api-schema build
pnpm --filter api lint
pnpm --filter api format:check
pnpm api:test:cov        # API unit tests + coverage report
pnpm api:test:e2e        # API e2e tests against isolated lobetrotter_test DB
pnpm --filter @lobetrotter/api-schema lint
pnpm --filter @lobetrotter/api-schema format:check
pnpm --filter client typecheck
pnpm --filter client lint
pnpm --filter client format:check
pnpm client:test:cov
pnpm worker:lint
pnpm worker:format:check
pnpm worker:test         # passes with zero tests via exit-code-5 handling
```

Lint/format checks for only the files changed in your push run automatically on `git push`.
Run them manually or bypass once in an emergency:

```bash
pnpm exec lefthook run pre-push
LEFTHOOK=0 git push     # bypass one push; git push --no-verify works too
```

## Known limits & roadmap

**Known limits today:**

- Audio is the only supported media type
- `GET /v1/media` is unpaginated
- `POST /v1/media` does not enforce `Idempotency-Key`, so a dropped `201` response can produce a duplicate row on retry
- No `/health` endpoint, authentication, or remote audio playback endpoint yet — **do not expose this API publicly as-is**

**Roadmap:**

- **Next milestone — worker development & API integration:**
  - Worker scaffold is in place (`apps/worker`): uv-managed Python 3.15 package, dev container, workspace scripts, and lint/test CI.
  - API publishes domain events to a RabbitMQ topic exchange + queue, carrying a storage reference for the uploaded audio (the broker is not in `docker-compose.yaml` yet).
  - Broker-decoupled, DB-less Python worker consumes events, fetches the audio via the storage reference, transcribes and embeds it, uploads embeddings as `.parquet` to Supabase Storage, then notifies the API.
  - API pulls the Parquet embeddings back from Supabase and persists them in PostgreSQL (`pgvector`), advancing `status` to `DONE` (or `ERROR` on failure).
- **Processing & RAG pipeline (after the worker):**
  - `pgvector` (`vector(1536)` + HNSW) storage of transcript embeddings.
  - RAG query endpoint (`POST /v1/media/query`) answering questions grounded in the user's own voice memos, with Server-Sent Events (`@Sse`) status hints.
  - Privacy-safe OpenTelemetry tracing + Jaeger (`:4318` OTLP HTTP).
- **Media ingestion hardening:**
  - `/health` database readiness endpoint.
  - Bounded keyset pagination on `GET /v1/media` (`?limit=`, `?before=`).
  - `Idempotency-Key` header on `POST /v1/media`.
- **Media expansion:** add photo, video, text-document, and PDF media types with matching validation, extraction, and embedding strategies; the aggregate and API contract are designed to absorb new kinds without reshaping the ingestion flow.
- **Client:** a thin `Ask` view for RAG queries and SSE-driven status refresh on top of the backend endpoints.

