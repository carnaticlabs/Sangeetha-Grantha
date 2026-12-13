| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.5.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Navigation |

# Feature map

---

This is the current capability map for Sangeetha Grantha, reviewed against the conductor registry and repository on 2026-12-13. Use it to distinguish working behavior, operational prerequisites, and planned experiences. Track reports record past verification; they do not establish the state of a running deployment.

## Listener and student experience

| Capability | Implemented behavior | Boundary / next work |
|:---|:---|:---|
| Rasika shell | Home, Explore, Library, Settings; persistent appearance | Native-device acceptance remains open |
| Catalogue discovery | V2 discovery response; published selection and available feature content | Expanded editorial Home features remain later-release work |
| Search and browse | Explicit submitted query across compositions, ragas, composers; paging; UUID filters; V2 search returns collection and kshetra cards above kritis (TRACK-152); lexical search matches stored lyrics and the raga and composer pickers reach every entry (TRACK-159) | Tala, deity, temple, language, and form directories are not mounted in V2 |
| Entity pages | Raga/composer detail and works lists; aliases and raga lineage where available | Displayed metadata depends on stored reference coverage |
| Lyric reader | One source variant at a time; script/source selection; stored section labels; ordered ragas | No generated transliteration, playback, or notation renderer in the Rasika reader |
| Kshetras | Home shelf; list grouped by mandalam with an element filter; detail with nested shrines, kritis and recorded-gap state; reader temple link; search cards ([details](rasika-kshetra-exploration.md)) | Open in Google Maps appears only for temples with a reviewed place id (TRACK-154); embedded map is a follow-up track |
| Collections and cycle context | Reviewed cycles (Navavarana, Navagraha, Pancha Bhuta Sthala, Ratnatrayam, Ghana-raga Pancharatnam and others) as ordered collections; reader shows a kriti's position, neighbours, vibhakti and occasion (TRACK-150) | Only reviewed Dikshitar, Syama Sastri and Tyagaraja cycles |
| Lakshana facets | Browse and Explore filters and reader chips for vibhakti, tune, mandalam and the other reviewed discriminators (TRACK-153) | A facet is listed only where reviewed values exist |
| Library | Device-local bookmarks across restart | Account sync, collections, and recents remain planned |
| Accessibility | Large-text handling and reduced-motion behavior; native journey test targets | TalkBack, VoiceOver, and device runtime proof are still required |

Read the [mobile requirements](../mobile/README.md), [Rasika UI guide](../../05-frontend/mobile/README.md), and [TRACK-140 evidence](../../10-implementations/track-140-rasika-discovery.md).

## Editorial and sourcing experience

| Capability | Implemented behavior | Boundary / next work |
|:---|:---|:---|
| Catalogue editing | Metadata, structure, lyric variants, notation, tags, audit views | Musical form and section provenance require curator judgment |
| Search modes | Lexical, hybrid, and semantic selection in the admin list | Vector modes require a compatible active embedding profile and indexed documents |
| Bulk import | Manifest upload, batches, jobs/tasks/events, pause/resume/retry/cancel, review and finalization | Extraction success alone does not mean publication |
| Sourcing workspace | Sources/extractions, evidence/verification, quality summary screens | Coverage and audit-summary endpoints include placeholder responses |
| Curator review | Section issues and raga-resolution actions | Corpus corrections should be verified after reingestion |
| Mobile Preview | Read-only replica of Rasika inside the Curator Console, with search order, match reasons and a stale-index warning ([guide](../../05-frontend/admin-web/mobile-preview.md), TRACK-158) | Never edits data; searches that cost an embedding are re-run only on request |
| [Sangati](../../05-frontend/admin-web/sangati.md) (TRACK-160) | Published graph and list, shortest paths, tag repertoire, citations and reversible deity decisions | Active admins only. Clues and proposals do not verify a link. |
| [Rāga explorer](../../05-frontend/admin-web/raga-wheel.md) (TRACK-161) | Wheel, Table, Unplaced and Needs review share catalogue search and editor state | Comparison names are provisional. Historical family membership requires separate evidence. |
| Reference data | Composer, rāga, tāla, deity and temple management, aliases and identity rules | Review ambiguous names before resolving identity |
| Authentication | Admin-token exchange for JWT, stored role checks, JWT refresh; argon2id provisioning | Password provisioning is not an interactive password login; OAuth/OTP is deferred |

Read the [curator guide](../../05-frontend/admin-web/ui-specs.md), [bulk-import guide](./bulk-import/README.md), and [authentication reference](../../00-meta/quick-reference-auth.md).

## Platform capabilities

| Capability | Where to learn more |
|:---|:---|
| Public V1/V2 contracts, published visibility, strict query parsing | [API contract](../../03-api/api-contract.md) |
| Embedding profiles, overview/passage indexing, hybrid rank fusion | [Search guide](../../03-api/search.md) |
| Dikshitar kshetra & musicological metadata, macro indexing | [TRACK-145 implementation](../../10-implementations/track-145-dikshitar-kshetra-musicological-metadata.md), [Search guide](../../03-api/search.md) |
| Tyagaraja classification master and Ghana-raga Pancharatnam memberships | [TRACK-147 implementation](../../10-implementations/track-147-tyagaraja-musicological-classification.md), [concordance](./tyagaraja-classification-master.md) |
| Syama Sastri classification and edition adjudication (in progress), Tyagaraja collision split and re-index (in progress) | [TRACK-148](../../../conductor/tracks/TRACK-148-syama-sastri-edition-consultation-adjudication.md), [TRACK-149](../../../conductor/tracks/TRACK-149-tyagaraja-edition-consultation-collision-split.md), [re-index evidence](../../10-implementations/track148-149-reindex-search-evidence.md), [contract](./musicological-classification-contract.md) |
| Macro search floor and re-embed runbook | [Search guide](../../03-api/search.md), [TRACK-157](../../../conductor/tracks/TRACK-157-macro-search-followups.md) |
| Append-only revisions and per-section source provenance | [Versioned canon](../../04-database/versioned-canon.md) |
| Raga aliases, authority, match keys, resolution queue | [Raga identity](../../04-database/raga-identity.md) |
| Python extraction, canonical payloads, Kotlin persistence | [Ingestion architecture](./bulk-import/02-implementation/technical-implementation-guide.md) |
| Flyway schema and repeatable reference seeds | [Migrations](../../04-database/migrations.md) |
| Backend, frontend, worker, and mobile checks | [Quality guide](../../07-quality/README.md) |

## Plans and specialist documents

The documents below explain feature design or earlier implementation work. Check their lifecycle notice and the current guides before treating a proposal as shipped behavior.

- [Advanced notation and transliteration](./advanced-krithi-notation-transliteration.md)
- [Searchable deity and temple management](./searchable-deity-temple-management.md)
- [Dikshitar kshetra & musicological metadata](./dikshitar-kshetra-musicological-enrichment.md) (Implemented: [TRACK-145](../../10-implementations/track-145-dikshitar-kshetra-musicological-metadata.md))
- [Tyagaraja classification master](./tyagaraja-classification-master.md) (Implemented: [TRACK-147](../../10-implementations/track-147-tyagaraja-musicological-classification.md))
- [Content ingestion requirements](./intelligent-content-ingestion.md), [generic extraction history](./generic-scraping.md)
- [Database optimization](./database-layer-optimization.md), [development environment](./cross-platform-development-environment-standardisation.md)
- [Earlier Graph Explorer proposal](./graph-explorer.md), [global architecture proposal](./global-scale-architecture.md), [GCP strategy](./gcp-implementation-strategy.md)
- [Documentation integrity](./documentation-integrity-update.md), [commit workflow](./commit-guardrails-workflow.md)

The [product requirements](../product-requirements-document.md) describe intended outcomes. The [Conductor registry](../../../conductor/tracks.md) owns task status. The [documentation index](../../README.md) provides the complete reading map.

---

[Section index](./../README.md) · [Documentation home](./../../README.md)
