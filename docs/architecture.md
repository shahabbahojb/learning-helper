# Architecture

The system is a modular monolith. The React SPA and API are served from one origin in production; Caddy serves static assets and proxies `/api` and `/health` to ASP.NET Core.

- `KnowledgeBase.Domain` contains entities, invariants, and the explainable review scheduler.
- `KnowledgeBase.Application` contains feature contracts, DTOs, validation, document extraction, and normalization.
- `KnowledgeBase.Infrastructure` contains EF Core, ASP.NET Identity storage, PostgreSQL mappings, and application-service implementations.
- `KnowledgeBase.Api` contains HTTP concerns, authentication, antiforgery, rate limiting, Problem Details, and thin controllers.

Tiptap JSON is canonical topic content. The API extracts normalized plain text on every successful save. Each editable topic uses a bigint concurrency version carried over HTTP as an ETag/`If-Match` pair. Archive and restore use the same precondition so a stale browser cannot overwrite a newer state.

Important deferred modules—review sessions, full-text search endpoints, interview practice, attachments, Excalidraw, ink annotations, and revision history—fit the same feature boundaries without introducing another service or database.
