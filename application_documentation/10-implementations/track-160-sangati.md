| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.0.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Evidence record |

# TRACK-160 · Sangati graph and deity review

---

[Track and validation log](../../conductor/tracks/TRACK-160-carnatic-knowledge-graph.md) · [Curator guide](../05-frontend/admin-web/sangati.md) · [API contract](../03-api/api-contract.md#sangati-curator-graph-track-160)

## From an association to a decision

1. [Sangati](../../modules/frontend/sangita-admin-web/src/pages/SangatiPage.tsx) opens a published-work queue. A curator can enter from a tag, a published composition or a graph search. Graph and list views preserve ordered rāga occurrences. A path explains which recorded associations connect two nodes.
2. [Ktor routes](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/routes/SangatiRoutes.kt) check current membership. The service builds a graph from a PostgreSQL projection. Collection membership, tags and terms from indexed overview headers have distinct origins.
3. A curator reviews a particular work version and can cite a lyric passage or a source. A proposal leaves the primary deity unchanged. The [decision repository](../../modules/backend/dal/src/main/kotlin/com/sangita/grantha/backend/dal/repositories/SangatiDecisionRepository.kt) serializes retries, checks the locked work and evidence, records the decision and writes the audit entry in one transaction.
4. When the primary link changes, the transaction also snapshots the canon. [V71](../../database/migrations/V71__sangati_deity_reviews.sql) tracks the deity revision independently of decision history. Refresh the editor after another tab changes a link if browser notifications are unavailable.

## Evidence and limits

The track records API and database tests against disposable PostgreSQL and a [two-tab browser test](../../modules/frontend/sangita-admin-web/e2e/tests/sangati.spec.ts) using simulated decisions. The 13 December walkthrough observed 1,225 published works, 222 text leads and 11 additional place leads. These are dated observations. Neither a clue nor a shortest path verifies a dedication.

The initial queue, graph and search load the published projection before paging. Measure projection cost and memory before increasing the workload. A traversal can stop at 25,000 edges. A limited result leaves connectivity undecided.
