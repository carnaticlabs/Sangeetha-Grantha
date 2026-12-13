| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.5.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Current guide |

# UI-to-API map

---

This map connects implemented user journeys to route families. It is not a substitute for request DTOs or a count of all available endpoints. See [API contract](./api-contract.md) for exact boundaries.

| Surface / journey | API family | Notes |
|:---|:---|:---|
| Rasika Home | `/v2/catalogue/discovery` | Search entry remains independent of discovery success |
| Rasika Explore compositions | `/v2/catalogue/krithis`; `POST /v1/search/hybrid`; `POST /v1/search/semantic` | Krithis Lexical: query, composer/raga UUID filters, zero-based paging. Hybrid and Semantic: trimmed query, null filter ids, limit 30, no paging. Initial mode Hybrid. Raga and Composer tabs stay catalogue GETs. |
| Rasika raga/composer directories | `/v2/catalogue/ragas`, `/composers` | Directory query/paging; detail by ID |
| Rasika reader | `/v2/catalogue/krithis/{id}` and `/lyrics/{variantId}` | Metadata followed by one stored variant |
| Rasika search cards | `POST /v2/catalogue/search/hybrid`, `/semantic` | Collection and kshetra cards above kritis, with exact-title ordering |
| Rasika Browse facets and reader chips | `GET /v2/catalogue/facets`; facet filters on `/v2/catalogue/krithis`; `facetChips` on the reader | Lakshana facets, V2 only |
| Rasika collections | `/v2/catalogue/collections`, `/collections/{slug}`; `cycleContext` on the reader | Published reviewed cycles |
| Rasika kshetras | `/v2/catalogue/temples`, `/temples/{id}` | Root temples by mandalam; detail with shrines, kritis and place id |
| Rasika Library/Settings | Local repositories/store | No public account or sync endpoint |
| Console login | `/v1/auth/token`, `/v1/auth/refresh` | Stored role claims |
| Console lexical list/reference selectors | Legacy `/v1/krithis/search` and reference reads | Different DTOs from Rasika |
| Console Hybrid/Semantic | `/v1/search/hybrid`, `/semantic` | Ranked overview/passage matches |
| Console composition editor | `/v1/admin/krithis`, `/v1/admin/variants`, notation routes | Metadata, structure, variants, notation and related reads |
| Console imports/review | `/v1/admin/imports` | Source requests, review, reingest, validation |
| Console bulk import | `/v1/admin/bulk-import` | Upload, batches, jobs/tasks/events, controls/export |
| Console sources/processing | `/v1/admin/sourcing/sources`, `/extractions` | Source and run detail |
| Console evidence/verification | `/v1/admin/sourcing/evidence`, `/voting`, `/variants` | Source evidence, structural decisions, variant matching |
| Console curator issues | `/v1/admin/curator` | Section issues and raga-resolution queue |
| Console quality | `/v1/admin/sourcing/quality`, dedicated `/v1/admin/quality` routes | Some sourcing responses are placeholders; dedicated audits are distinct |
| Console Mobile Preview | `/v1/admin/preview/catalogue/*`, `/preview/mobile/*`, `POST /preview/search/{hybrid,semantic}`, `GET /preview/krithis/{id}/index-status` | Admin-only, read-only; see [Mobile Preview](../05-frontend/admin-web/mobile-preview.md) |
| Console rāga wheel, table and review lists | `GET /v1/ragas` | One shared query. Select positions and search in the browser. Refresh after a successful reference edit. |
| Sangati graph and tag repertoire | `GET /v1/admin/sangati/search`, `/neighbourhood/{id}`, `/path` under the same prefix | The tag dialog opens the tag’s published neighbourhood. |
| Published deity review | Under `/v1/admin/sangati`, GET `/queue` and `/works/{id}`, POST `/works/{id}/decisions` | The published metadata form links to review and omits the deity from ordinary saves. |
| Console reference management | `/v1/admin/composers`, `/ragas`, `/talas`, `/deities`, `/temples`, `/tags` | Per-entity contracts |

UI routes and API routes are different namespaces. The [console screen guide](../05-frontend/admin-web/ui-specs.md) documents redirects from older review/extraction/voting list pages. [App.tsx](../../modules/frontend/sangita-admin-web/src/App.tsx) and [Routing.kt](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/plugins/Routing.kt) are the executable maps.

Backend user/role routes do not mean the placeholder browser pages are complete. V2 schemas for later metadata directories do not mean those routes are mounted.

---

[Section index](./README.md) · [Documentation home](./../README.md) · [Feature status](./../01-requirements/features/README.md)

TRACK-143 Explore UX: Hybrid runs by default without a mode choice. The optional Search options disclosure labels Hybrid as All matches, Semantic as Related meanings, and Lexical as Titles & lyrics. Filter controls appear only in Titles & lyrics; discovery requests still omit filter ids.
