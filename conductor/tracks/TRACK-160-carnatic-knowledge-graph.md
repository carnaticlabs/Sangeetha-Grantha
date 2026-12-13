| Metadata | Value |
|:---|:---|
| **Status** | Completed |
| **Version** | 1.8.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |

# Sangati — the connected universe of Carnatic music

**ID** TRACK-160

**Updated:** 2026-12-13

## Goal

Give curators a way to discover gaps, correct catalogue records and establish new connections with inspectable evidence.

## Context

[Viśvarūpa](https://github.com/HimanshuMohanty-Git24/visvarupa) makes connections inspectable at their source. Sangati starts with the existing catalogue and its lyric variants. See [domain rules](../../application_documentation/01-requirements/domain-model.md#6-musicological-correctness-rules-lakshana).

## Intent

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### Problem

Only nine published works have a direct deity link. How can curators inspect, correct or form connections without turning guesses into catalogue facts?

### Proposed outcome

Start with curators. Let them travel from a work to its composer, rāgas, place and deity, identify gaps and correct the data. Verification requires a curator decision supported by evidence specific to that relationship. Temple associations and keyword matches remain suggestions.

### Affected users and systems

Curators using the React admin console, the Ktor API and PostgreSQL. Listener access follows later.

### Constraints

Preserve catalogue identities, publication boundaries, musical forms and ordered rāgamālika sequences. A place association does not establish where a work was composed. A temple deity does not establish a dedication.

### Open questions

Both original questions are resolved in the accepted outcome.

## Spec

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### Baseline and review sample

Read-only local snapshot, 13 December 2026. Count distinct published work IDs, including 1,222 krithis and three swarajathis. All 1,225 have rāga rows. Of these, 499 have a place, nine have a direct deity and 1,224 have web sources. The nine recorded associations require the same verification standard as new links.

Of the 1,216 missing direct links, 1,168 have a Latin-script pallavi joined through variant and section IDs belonging to the same work. A narrow, case-sensitive whole-word screen for `rAma`, `kRshNa`, `Siva`, `kAmAkshi`, `kAmAkshI`, `gaNapatau` and `gaNapatiM` identified 222 distinct works. Eleven additional works have only a place clue under this screen. The remaining 983 stay discoverable. These are review counts, never estimates of correct dedications.

### Requirements

1. **Explore.** Open Sangati from admin navigation or a work editor deep link. Search by title, composer, rāga, deity or place. Show a bounded, keyboard-accessible neighbourhood with a list alternative, counts and pagination. Label each edge and offer back navigation, shortest paths and a link to the existing editor. Retain the queue position after edits. Use stable IDs and display all ordered rāga occurrences, including repeats.
2. **Triage.** Default to published works missing a deity. Filter by composer, rāga, place, evidence type and review outcome. Distinguish missing, recorded, verified, disputed and stale links. Show clues separately and exclude them from factual paths. Provide manual review even without a clue. A review can conclude that a dedication is indeterminate or inapplicable. Track unresolved works separately from reviewed outcomes.
3. **Inspect.** Show original text, script, section, variant, matched span, surrounding text and alternate readings alongside work sources and place context. Preserve original case and diacritics. Clearly separate a mention from a dedication. For example, the pallavi of `hErambAya` includes `Siva kumArAya`. A hit for `Siva` cannot determine the addressee. Deduplicate clues across transliterations of the same passage.
4. **Decide.** Let the curator propose a canonical deity manually, verify an existing link, add, replace or explicitly clear a direct link, reject a clue, dispute a link or defer. Preview the before and after values and public impact before confirmation. Require a reason for each decision. Rejecting a clue leaves the current link intact. Defer ambiguous cases and route missing reference entities to reference management. Never auto-create a deity from text. No bulk acceptance.
5. **Verify.** A verified dedication requires an authenticated curator, timestamp, rationale and a work-specific passage or precise source locator that supports this particular relationship. A URL alone, a lexical hit, model score or place match cannot verify it. Bind verification to the target ID and evidence revision. Changed text, replaced targets and withdrawn evidence invalidate the badge and reopen review. Show decision history. Reversal creates a new audited decision.
6. **Measure.** Report distinct works by recorded coverage, verified coverage, open gaps, deferred, disputed and reviewed without a dedication. Show denominators and active filters. Never reward filling every null. Keep the nine initial links visible without granting verification.

### Design

- **React admin.** Add a Sangati route with a queue, graph or list, and evidence inspector. Use TanStack Query and invalidate graph, editor and queue data after successful writes. Reuse existing reference pickers and editor for general metadata. Direct graph writes initially cover deity relationships only.
- **Ktor.** Under the existing admin API and stored-role checks, expose paged neighbourhood and review queries, a bounded shortest-path query and a decision command. Use the current ADMIN gate until a narrower permission is approved. Serializable DTOs carry typed IDs, relationship, status, evidence locators and version. Derive actor identity from the authenticated principal. Never expose clues or review notes through public endpoints.
- **PostgreSQL.** Project the graph from existing foreign keys and ordered krithi_ragas rows. Preserve distinct work-to-place and place-to-primary-deity edges. Use additive Flyway migrations and aligned Exposed tables for decisions and evidence with foreign keys, valid action constraints and unique request IDs. Keep krithis.deity_id authoritative for the single primary association. Multiple plausible targets can remain under review. Do not flatten multiple dedications into one verified claim.
- **Consistency.** In one DatabaseFactory.dbQuery transaction check the expected record and evidence versions, validate locator ownership, persist the decision, apply any confirmed catalogue change and append AUDIT_LOG. Reject stale submissions with 409 and offer reload. Retries of identical commands must be idempotent. Roll back the whole change on audit failure. Existing editor or import changes cannot retain an obsolete verified badge.
- **Publication.** Suggestions, rejection, disputes and deferrals do not alter published metadata. Only an explicit authorised catalogue edit changes the existing public field. Preserve workflow state and show when a change immediately affects a published work.

### Flagged concerns and acceptance checks

- KrithiRepository.update currently skips null deity values. Use an explicit clear action. An omitted value in an unrelated editor save must preserve the field. Test both.
- Verify the Navagraha neighbourhood, a cross-composer path and the 10- and 34-entry rāgamālikas against the snapshot. Use fixtures for automated checks so future catalogue growth does not break tests.
- Test distinct case forms, a mention in a compound, conflicting evidence, missing references, duplicate script variants and a place-only lead. None may cause automatic assignment.
- Prove unauthorised writes, cross-work evidence and stale saves fail without changes. Exercise add, replace, clear, rejection, reversal, evidence invalidation and audit rollback. Verify public responses contain no private review data.

### Subsequent experiences

| Experience | Curator use | Dependency |
|---|---|---|
| Cosmos | Explore dense or isolated clusters in 3D with a synchronised list | Bounded graph and measured rendering performance |
| Rāga genealogy | Inspect parentage, scales and conflicting assignments | Reviewed parent references and scale evidence |
| Kṣetra atlas | Review place matches and inspect associated works | Reviewed locations, coordinate coverage and place types |
| Sāhitya connections | Compare epithets and parallel passages across scripts | Section anchors, variant alignment and reviewed aliases |
| Composer journeys | Compare repertoires through shared rāgas and places | Typed paths without inferring travel or influence |
| Ask Sangati | Answer questions with inspectable paths and citations | Permission-aware retrieval and abstention on missing evidence |

### Open questions carried forward

None from intent. The accepted specification uses one curator with relationship-specific evidence for verification and retains one primary deity per work in the first release.

## Plan

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### First release and sequence

Deliver one admin workflow from a missing deity to an evidence-backed decision. A curator can also start from any of the nine recorded associations, inspect the source and challenge it. The six subsequent experiences remain follow-on work. The first release supplies their graph, evidence and review foundations.

Paths below use the existing Kotlin package roots under `modules/backend/{api,dal}/src/main/kotlin/com/sangita/grantha/backend/{api,dal}` respectively. Web paths are relative to `modules/frontend/sangita-admin-web/src`. Test paths mirror production packages under `src/test/kotlin`.

#### 1. Establish the contract and fixtures

- [x] Add `SangatiDtos.kt` under `modules/shared/domain/src/commonMain/kotlin/com/sangita/grantha/shared/domain/model`. Define typed node IDs, relationship directions, ordered rāga occurrences, evidence anchors, decision commands, conflicts and pagination. Update `openapi/sangita-grantha.openapi.yaml` and `application_documentation/03-api/api-contract.md`.
- [x] Define the admin API under `/v1/admin/sangati`. GET endpoints cover search, neighbourhood, path, queue with counts and work detail with history. POST `/works/{id}/decisions` accepts an action, expected version, request ID, reason and action-specific target, clue, evidence or prior decision ID. Server derives actor and before values. Return 400 for malformed input, 401/403 for access failures, 404 for missing resources and 409 for conflicting state.
- [x] Reuse CatalogueTestFixtures and inline test records in service, route and DAL tests. Cover shared and repeated rāgas, absent text and case-sensitive clues. Check the nine-work place and alternate readings against local data. Keep live UUIDs and the local preview export out of test dependencies.

#### 2. Prove durable evidence and atomic writes first

- [x] Add `database/migrations/V71__sangati_deity_reviews.sql`, DAL parameterised Exposed SQL in `repositories/SangatiDecisionRepository.kt` and wiring in `SangitaDal.kt`. Document in `application_documentation/04-database/schema.md`. Add review state per work, append-only decisions and evidence snapshots. Enforce actor, work, target and prior-decision ownership, valid action shapes, unique actor/request keys and per-work sequence numbers. Index work history and review filters. No seed changes or automatic verification.
- [x] Store the original lyric-row or source ID, a fingerprint covering section and variant identity for lyrics, an exact excerpt, and a locator. Preserve historical anchors when live lyric or source rows disappear. Use nullable live references with deletion-safe snapshots or resolve snapshot IDs at read time. Validate joins to the same work and reject empty, mismatched or URL-only citations. A source without a checksum needs a precise locator and recorded excerpt. External page changes are detectable only after local refresh.
- [x] Implement the action rules in API `services/SangatiService.kt`. Run the write through one DAL `DatabaseFactory.dbQuery` using the existing nested transaction support in `DatabaseFactory.kt` and `AuditLogRepository.append`. Lock the work first, then review and cited rows in stable order. Recheck the request key before version checks. Replay an identical committed request, reject reuse with a different payload and handle concurrent unique-key races without duplicate events.
- [x] Compare an opaque version covering the current work, decision sequence and relevant evidence. Validate action preconditions, append decision and evidence, update the primary field only when authorised, increment review version and audit actor, before/after values and decision ID. A failure rolls back everything. Reversal references the prior decision and revalidates current state and evidence. Never restore an obsolete badge.

| Decision | Catalogue effect | Review effect |
|---|---|---|
| Propose, reject clue or defer | None | Retain target or clue identity and reason. A changed clue can return. |
| Verify current | None | Require matching current target and specific supporting evidence. |
| Add or replace | Confirmed canonical target only | Recorded unless explicitly verified with valid evidence in the same command. |
| Clear | Explicitly set deity to null | Preserve former target and reason. Reopen the gap. |
| Dispute | None | Suspend verification and surface for review. |
| Indeterminate or inapplicable | None | Record reviewed outcome separately from unresolved gaps. |
| Reverse | Explicitly preview any restoration | Append a compensating decision with fresh conflict checks. |

#### 3. Protect existing edits and revalidate evidence

- [x] Inspect and update DAL `repositories/KrithiRepository.kt`, and web `utils/krithi-mapper.ts`, `pages/KrithiEditor.tsx` and `components/krithi-editor/MetadataTab.tsx`. Preserve existing create behaviour. Omit deity values when editing published works. Use Sangati to change them. Drafts retain the existing picker. For legacy updates, accept the same deity as a no-op and reject a different supplied target with a conflict on published works. Compare under the work lock and preserve existing partial-update semantics. Never reinterpret an absent or null legacy field as clear.
- [x] Track direct target changes with a database-maintained relationship revision so editor and import writes, including A → B → A, cannot revive old verification. Compare live evidence identity, revision and content against the saved anchor on detail, queue and graph reads. Treat missing or changed anchors as stale and reopen review without writing during reads. Exercise replacement and deletion through `KrithiLyricRepository.kt`. Keep public DTOs unchanged.

#### 4. Build the read model and expose admin routes

- [x] Add DAL `repositories/SangatiGraphRepository.kt` and the V71 review views. Project typed links from reference IDs and ordered `krithi_ragas`. Preserve repeated occurrences in detail. Keep place-to-deity separate. Traverse recorded associations only, with status and direction visible. Use breadth-first expansion over a request-scoped adjacency index with a visited set, deterministic ordering and server limits. Distinguish a search limit from a proven absence of a path.
- [x] Start with published works. Compute counts by distinct work before paging, with stable title/ID ordering and shared filter predicates. Separate link status, review outcome and clue type. Include works without lyrics or matches. Return excerpts only on demand. Profile the full projection and inspect query plans for join multiplication and per-node queries.
- [x] Use a grouped, parameterised query in `SangatiGraphRepository.kt` for the initial seven exact Latin tokens and separate temple context. Highlight matching text in the inspector. Group Latin pallavi tokens by work while exposing all script readings. Never use normalised search strings to establish dedication. Do not invent canonical entities for unmapped tokens.
- [x] Register `routes/SangatiRoutes.kt` via `di/AppModule.kt` and `plugins/Routing.kt` inside existing `authenticate("admin-auth")` and `requireRole(Roles.ADMIN)`. Test both read and write guards, including a revoked role. Do not mount under public or mobile preview routes.

#### 5. Deliver the curator workflow

- [x] Add `types/sangati.ts`, `api/sangati.ts`, `hooks/useSangati.ts` and `pages/SangatiPage.tsx`. Wire `App.tsx`, `types.ts`, `components/Sidebar.tsx` and `pages/KrithiEditor.tsx`. Preserve filters, focus and pagination in the route. Restore the next visible queue row after a decision. Refresh the displayed deity on return without discarding unsaved metadata.
- [x] Build `components/sangati/{ReviewQueue,ConnectionGraph,EvidenceInspector,DecisionDialog}.tsx`. Provide keyboard-accessible list and graph views, labelled edges, path limits, alternate readings, reference lookup and history. Show public impact and old/new values before confirmation. Require reasons and verification evidence. Disable duplicate submission, preserve drafts on conflict, reload before retry and refresh work, graph, counts and history after success.
- [x] Document the curator procedure and recovery steps in `application_documentation/05-frontend/admin-web/sangati.md`. Separate the live read-only walkthrough from decision tests on disposable data. Never apply sample decisions to the live catalogue as part of validation.

### Risks and alternatives

| Risk | Mitigation and trade-off |
|---|---|
| A stale editor silently overwrites a reviewed public association | Highest risk. Prove concurrency, explicit clearing and audit rollback before connecting the UI. Inventory legacy callers before changing update semantics. |
| Import replacement deletes cited sections | Snapshot locators and validate against live rows. Cascading history deletion would lose evidence. Hard references alone could block reimport. |
| Keyword matches inflate coverage | Keep suggestions outside verified counts and paths. Test case-sensitive distinctions and compound mentions. |
| High-degree hubs overwhelm the browser | Page neighbourhoods and cap traversal. Defer a second graph database and 3D renderer until measured loads justify them. |
| Reverting the UI leaves published changes in place | Disable the admin route and writes first if needed. Retain additive tables and history. Correct individual records through audited reversals after service recovery. |

### Proof and release criteria

| Check | Required evidence |
|---|---|
| `make test` | API `SangatiServiceTest.kt` and `SangatiRoutesTest.kt` cover paths, identity, permissions, evidence ownership, add, reverse and conflict mapping. |
| `make test-integration` | DAL `SangatiDecisionTest.kt` on Flyway-migrated Testcontainers proves concurrent retries, forced transaction rollback, stale evidence, explicit clear, editor conflict, case-sensitive matching and clue rejection. Run existing audit and junction tests too. |
| `make test-frontend` and web `bun run typecheck`, `bun run build` | `pages/SangatiPage.test.tsx` and mapper tests cover draft preservation, unchanged editor saves and confirmation. |
| Browser exercise | Add `modules/frontend/sangita-admin-web/e2e/tests/sangati.spec.ts`. Intercept Sangati API requests in the browser test for graph → review → inspect → decide → reload → reverse. Confirm primary field changes independently in the real API tests. Use two tabs for stale-save recovery. |
| Read-only snapshot comparison | Reconcile the initial 1,225 works, nine direct links, 222 text leads and 11 further place leads if unchanged. Inspect Navagraha, a cross-composer path and 10/34 ordered rāga occurrences. Investigate drift without hard-coding totals. |
| `make check-docs` and `make check-doc-impact` | Validate links, contract, database and admin documentation. Compare the final diff with this plan and record any divergence. |

## Progress Log

- **2026-12-13** — Explored the published catalogue and tested an offline graph preview.
- **2026-12-13** — Seshadri accepted curator-first intent. Audited missing links, prepared a local review sample and drafted the specification. No catalogue writes.
- **2026-12-13** — Seshadri accepted the specification. Drafted the implementation plan for review.

- **2026-12-13** — Seshadri accepted the implementation plan and requested the existing console style. Delivered the admin release in the shared shell, including dark mode. [Curator guide](../../application_documentation/05-frontend/admin-web/sangati.md).
- **2026-12-13** — Consolidated review reads and clue extraction into the graph repository and PostgreSQL views. Used bound SQL through Exposed instead of duplicating the view definitions in table objects. The existing request model remains compatible. Published deity writes go through the decision command. The editor listens for successful decisions from other tabs.
- **2026-12-13** — Local read-only walkthrough reproduced 1,225 works, 222 text and 11 additional place leads, the nine-work Navagraha place, a cross-composer path and 10/34 rāga occurrences. A single warm EXPLAIN ANALYZE returned 1,267 ordered rows in 87.5 ms. The initial implementation loads the full published projection for search, graph and queue requests. Revisit database pagination and caching before larger or public workloads.
- **2026-12-13** — Backend test and integration tasks passed. The integration suite overlaps the general suite. Frontend tests, typecheck, production build and isolated two-tab Playwright scenario passed. The browser test simulates writes. Ktor and DAL tests write to disposable PostgreSQL. No decisions were applied to the local catalogue.

- **2026-12-13** — Browser feedback follow-up. Attached passage and source citations to proposals without changing the published deity. Added tāla edges, musical form search and a composer view with work-specific rāga and tāla branches. Tested the supplied Syama Sastri page, dark mode, both citation actions and a proposal preview with a simulated submission.
- **2026-12-13** — Added navigable reviewed collections, catalogue tags and indexed composition keywords. Graph search returns matching terms and linked works. Keyword IDs are deterministic by field and value. Only published overview headers supply indexed fields. No catalogue changes or automatic verification.
- **2026-12-13** — Linked tag names to a paged published repertoire dialog and Sangati. Removed the Navagraha Mandapa shortcut. Graph and List remain selectable at narrow widths. Checked the Abhayamba collection and Aada Modi Galadae at 1177 × 864.
- **2026-12-13** — Verified the Bālahamsa to Tyagaraja path through daNDamu. Added destination guidance, search focus, Escape cancellation, origin exclusion and a connected route with labelled steps.
