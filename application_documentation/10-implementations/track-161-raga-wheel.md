| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.0.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Evidence record |

# TRACK-161 · Rāga wheel and tradition comparison

---

[Track and validation log](../../conductor/tracks/TRACK-161-raga-wheel.md) · [Curator guide and sources](../05-frontend/admin-web/raga-wheel.md) · [Browser checks](../07-quality/README.md#curator-exploration)

## How the explorer preserves identity

[Reference Data](../../modules/frontend/sangita-admin-web/src/pages/ReferenceData.tsx) shares a TanStack Query cache with the editor. The [classifier](../../modules/frontend/sangita-admin-web/src/utils/ragaFamilies.ts) groups number claims before resolving parent IDs. A disputed position stays empty and links to its competing records. Each ID contributes to one count. A child’s sorted index determines which group of 20 to reveal.

The [comparison dataset](../../modules/frontend/sangita-admin-web/src/data/melaComparison.ts) keys names by scheme and position. The [navigation code](../../modules/frontend/sangita-admin-web/src/utils/ragaNavigation.ts) can select a position without constructing a catalogue ID. Switching schemes preserves recorded scales and family membership. All readings remain provisional, with explicit gaps at Asampūrṇa 13 and 14. No migration, historical membership or public API change was required.

## Verification on 13 December 2026

| Check | Observation |
|:---|:---|
| Local catalogue and SQL reconciliation | 1,013 distinct records, comprising 72 parents, 884 direct janyas, 57 unplaced and zero needing review |
| Live Chrome at 1440 × 950 light and 375 × 950 dark | One catalogue GET per walkthrough, zero API writes and no horizontal overflow. Balahamsa revealed Bālahamsa under Harikāmbhōji at 28. All 104 children were reachable. |
| Automated checks | 179 frontend tests across 26 files, three isolated Playwright scenarios, typecheck and changed-file ESLint passed. The build passed with a 619.23 kB main chunk warning. |
| Editor | Fixture tests covered creation, cancellation, reassignment, deletion, a failed save, delayed reads, retry and a missing ID. Live catalogue writes were excluded. |

An independent musicological review is still open. The browser observations cover the listed viewports and themes only.
