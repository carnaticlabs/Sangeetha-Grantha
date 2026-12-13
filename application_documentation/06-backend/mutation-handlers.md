| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.3.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Current guide |

# Mutation handling and audit boundaries

---

Backend routes parse requests and delegate to services. Services coordinate domain decisions; repositories execute SQL inside `DatabaseFactory.dbQuery`. Return explicit serializable DTOs across those boundaries.

## A controlled mutation

1. Authenticate and enforce the required server-side role.
2. Validate identifiers, payload fields, ownership and operation state.
3. Resolve domain identity using canonical references and evidence.
4. Persist the intended changes in the appropriate transaction boundary.
5. Record the audit event and, for accepted canon changes, the required revision/provenance.
6. Return the actual persisted result and a meaningful failure when the operation cannot complete.

Do not confuse a requested invariant with an automatic guarantee across independently called repositories. Review the real service transaction boundary when adding multi-step changes. Use tests to establish failure atomicity where required.

## Published deity decisions

The ordinary composition update rejects a different non-null deity ID on a published work. The console omits that field and opens [Sangati](../05-frontend/admin-web/sangati.md) for review.

1. Read the work version and evidence. The [service](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/services/SangatiService.kt) validates the action, target, reason and citation against that work.
2. The [repository](../../modules/backend/dal/src/main/kotlin/com/sangita/grantha/backend/dal/repositories/SangatiDecisionRepository.kt) serializes actor/request retries. A successful replay returns the original ID. Reusing the key with another payload or work conflicts.
3. For a new command the transaction locks the published work, protects the evidence while checking the version, then records the decision, optional citation and [audit entry](../04-database/audit-log.md#trace-a-sangati-decision). A changed deity also updates the work and creates a canon revision.
4. On HTTP 409, reload the detail and compare the draft with the current evidence. Submit a new request ID for a revised decision. A reversal targets the latest eligible link decision on that work.

## Corpus-specific rules

Lyric sections belong to a composition and a specific variant. Ordered raga membership belongs in `krithi_ragas`, not only a primary foreign key. Unknown raga identity requires controlled resolution. Accepted source corrections use extraction/reingestion/curation rather than new one-off corpus SQL migrations.

[Versioned canon](../04-database/versioned-canon.md) records historical section text; [audit logging](../04-database/audit-log.md) records mutation events. Both differ from the public current-state reader model.

## Source references

- [Admin routes](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/routes/AdminKrithiRoutes.kt)
- [Import service](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/services/ImportService.kt)
- [Raga resolution](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/services/RagaResolutionService.kt)
- [DAL repositories](../../modules/backend/dal/src/main/kotlin/com/sangita/grantha/backend/dal/repositories)
- [API contracts](../03-api/api-contract.md), [quality scenarios](../07-quality/integration-tests-approach.md)

---

[Section index](./README.md) · [Documentation home](./../README.md) · [Feature status](./../01-requirements/features/README.md)
