| Metadata | Value |
|:---|:---|
| **Status** | In Progress |
| **Version** | 0.4.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |

# Rāga wheel and tradition comparison

**ID:** TRACK-161

**Owner:** Seshadri

**Created:** 2026-12-13

**Updated:** 2026-12-13

## Goal

Let curators explore rāga families visually alongside the existing reference table.

## Context

[Reference tree](TRACK-092-raga-tree-grid-ui.md) · [Rāga identity](../../application_documentation/02-architecture/decisions/ADR-017-raga-reference-entity-identity-resolution.md) · [Sangati](TRACK-160-carnatic-knowledge-graph.md)

## Intent

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### Problem

I want to see the 72 mēḷakartas as named spokes and click one to explore its janyas. Where do rāgas outside the cycle belong, and how can I compare the Asampūrṇa tradition?

The local catalogue on 13 December 2026 contains 72 numbered parents, 884 directly linked rāgas and 57 without a parent. The existing header counts the latter two groups together.

### Proposed outcome

Move between the existing table, a wheel of 12 chakras with six spokes each, and a view of unplaced entries. Find a family by name or number, inspect scales and see the catalogue janyas of the selected parent. Compare the same position in the Sampūrṇa and Asampūrṇa schemes. Show tradition-specific evidence separately from modern catalogue parentage.

### Affected users and systems

Curators using Reference Data → Ragas. Preserve search, editing and keyboard access.

### Constraints

Shared position alone establishes neither identity nor ancestry. Keep missing parentage distinct from documented exceptions. Avoid automatic catalogue changes. Cross-check the [comparison table](https://en.wikipedia.org/wiki/Asampurna_Melakarta) against [Rāgāṅga Mālikā](https://www.dikshitar.org/ragangamalika) and the Saṅgīta Sampradāya Pradarśinī before asserting historical links.

### Open questions

Which edition and review process should establish tradition-specific janya links? Start with a labelled reference comparison and reserve historical membership for sourced claims.

## Spec

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### Requirements

**Explore a family.** Reference Data → Ragas opens the wheel, with Table and Unplaced alongside it. Keep Create New and the existing reference editor available. Show live counts for numbered parents, linked janyas and unplaced records. Show a separate review count when data conflicts exist.

1. Render 72 stable positions clockwise from the top. Each of the 12 named chakras contains six consecutive positions. Distinguish positions 1–36 (śuddha madhyama) and 37–72 (prati madhyama) using text and colour. Show each number and name inside its spoke at desktop widths.
2. Start at position 1 unless the curator already chose a position. Selecting a spoke highlights it and updates the family panel in place. Show number, chakra, madhyama, catalogue name, ārohaṇa, avarohaṇa and the count of direct janyas.
3. List children alphabetically with stable ordering for duplicate names. Expand each child to see both scale directions and its editor link. Show the first 20, then offer additional groups of 20 until all are visible. Distinguish an empty family from unavailable data. Display missing scale fields as “Not recorded”.
4. Search by exact position number, catalogue name, normalised spelling or comparison name. Prefer exact matches. Show the parent and scheme for ambiguous results. Selecting a child opens its family and reveals that child even beyond the initial 20. Selecting an unplaced result opens Unplaced. Clearing search preserves selection.
5. Switching between Wheel and Table retains the selected catalogue family and search. Reveal the selected family in the table. Returning from the editor restores context and reflects saved changes. If a record moved or disappeared, show its new placement or explain that it is unavailable.

**Compare traditions.** Within Wheel, switch between Sampūrṇa and Asampūrṇa without changing the selected number. Display both names with their respective traditions and a source link for the comparison. The wheel labels follow the selected scheme. The catalogue scale and janya list always identify their catalogue parent by name. For example, at position 1 the comparison may show Kanakāmbari while the family heading still says “Catalogue janyas of Kanakāngi”.

The first release compares names by position only. Show “Reference pending” for missing or unresolved readings. A historical name alone cannot open a catalogue editor, supply a scale, create an alias or transfer janyas between systems. Retain any independently recorded catalogue row of the same name in its actual family.

**Inspect unplaced records.** Give unnumbered records with no parent their own searchable view with scales and access to the existing editor. Call these records “Unplaced”. A missing parent does not establish that a rāga lies outside either system. Reserve “Outside the cycle” for a future sourced classification. Show broken references and conflicting assignments with their reason under Needs review.

**Access and presentation.** Use the console’s typography, colours and light/dark themes. Provide a keyboard-operable numbered selector with full names, visible focus and a spoken selection summary. Support touch without hover. Where full spoke labels would overlap, use a numbered wheel with a readable selector and stack the panel below it. Keep the table available at every width.

### Design

The React admin page in `modules/frontend/sangita-admin-web/src/pages/ReferenceData.tsx` owns the selected view, scheme, position, record ID and search. The wheel, family panel and existing `components/reference-data/RagaTreeGrid.tsx` share one classification of the same response. Use the existing `getRagas()` client for `GET /ragas` through the page’s data layer. Selecting a spoke requires no extra request. Retain current authorised create, edit and delete flows. Browsing is read-only.

| Catalogue state | Treatment |
|---|---|
| Unique integer `melakartaNumber` from 1 to 72 and no parent | Occupies that numbered position |
| No number and `parentRagaId` resolves to a valid numbered parent | Direct janya of that exact ID |
| Neither number nor parent | Unplaced |
| Duplicate or invalid number, simultaneous parent and number, missing target, self-link or non-mēḷakarta parent | Needs review with reason and access to the affected rows |
| Position has no unique valid parent | Keep its place on the wheel and explain the gap or conflict |

Count each catalogue ID once. Empty positions add no records. Filtered totals must be distinguishable from whole-catalogue totals. Preserve recorded scale order, repeated notes, script and diacritics. Fold spellings only for lookup and retain distinct IDs even when names coincide.

Keep the comparison in a separate versioned reference dataset keyed by scheme and position. Include display name, source title, URL or edition and locator, and review state. Present provisional readings explicitly. Validate coverage of positions 1–72 and reject duplicate entries per scheme. The comparison remains usable with gaps. No new database schema, seeds, public API, Sangati edges or automatic data corrections are proposed.

### Flagged concerns

- Follow [domain model §6](../../application_documentation/01-requirements/domain-model.md#6-musicological-correctness-rules-lakshana) and ADR-017. Never infer parentage by matching scale subsets, shared position or spelling. Preserve differences between historical sources.
- The existing grid treats every non-numbered record as a janya in its totals. Its data loader can return an empty array after request failure. Distinguish loading, failed request with retry, successful empty catalogue, no search matches and an empty family.
- A historical reference must remain traceable to its source. The illustrative comparison in the intent preview is provisional. Publishing a verified historical family requires separate evidence and review.

### Acceptance criteria

| Scenario | Observable result |
|---|---|
| Load the 13 December snapshot | 1,013 records reconcile as 72 parents, 884 direct janyas and 57 unplaced. These are snapshot checks, never constants. |
| Select 6, 7, 36, 37 and 72 | Chakra and madhyama boundaries are correct. A missing or duplicated position never shifts its neighbours. |
| Search for Balahamsa | The snapshot opens Bālahamsa under 28, Harikāmbhōji, and reveals its recorded scales. All 104 children of that parent are reachable. |
| Switch schemes at 1, then return | The position is stable, the comparison is attributed and the parent ID, child IDs and catalogue scales are unchanged. |
| Supply an unplaced row, a dangling parent and two parents with the same number | Every row is reachable exactly once in the counts. The duplicate position has no arbitrarily chosen parent. |
| Navigate by keyboard, touch and mouse at phone and desktop widths in both themes | The same families and comparison names can be reached without hover or clipped controls. Switching views and returning from edit preserves context. |
| Fail the catalogue request, retry and browse | Failure offers retry. Recovery restores real counts. Searching and changing modes cause no catalogue writes. |

### Open questions carried forward

Which edition of the Saṅgīta Sampradāya Pradarśinī and which reviewers should establish historical janya links? This remains open for a future evidence-backed extension. The initial comparison can proceed with clearly attributed reference names and explicit gaps.

## Plan

**Status:** Accepted

**Accepted by:** Seshadri

**Accepted at:** 2026-12-13

### Delivery approach

Extend the existing Reference Data screen. Keep the authenticated editor and catalogue API. The initial release adds a read-only comparison of names and exposes existing catalogue relationships. It introduces no schema changes, imports, automatic assignments or new write endpoints.

### Files and order of work

Paths in this table are relative to `modules/frontend/sangita-admin-web/`. Component paths beginning with `reference-data/` are under `src/components/`.

| Order | Files | Work and completion condition |
|---|---|---|
| 1 | `src/utils/ragaFamilies.ts`, `src/utils/ragaFamilies.test.ts` | Build a pure classification from the existing `Raga` type. Index IDs and group all number claims before assigning any parent. Reserve 72 fixed slots. Classify each ID once, retain conflict reasons and expose sorted children, counts and search results. Test malformed inputs before connecting the UI. |
| 2 | `src/data/melaComparison.ts`, `src/data/melaComparison.test.ts` | Prepare 12 chakra labels and a versioned, source-attributed comparison for the 72 positions. Cross-check the named references in the intent. Record source locators and provisional or unresolved readings. Validate numbers, uniqueness, coverage and attribution. Represent gaps explicitly. Obtain a musicological review before presenting any reading as reviewed. |
| 3 | `src/hooks/useRagas.ts`, `src/hooks/useReferenceData.ts`, `src/pages/ReferenceData.tsx` | Extract the existing TanStack Query definition for `['ragas']` and `getRagas()`. Enable it on the reference page only while Ragas is active. Bypass the generic `loadData` branch for Ragas, including refresh after mutations, so errors remain distinguishable from empty data. Leave other entities on their existing paths. |
| 4 | `src/utils/ragaNavigation.ts`, `reference-data/RagaExplorer.tsx`, `reference-data/RagaTreeGrid.tsx`, `reference-data/index.ts` | Share one header, search control and classified dataset across Wheel, Table, Unplaced and Needs review. Keep selection, scheme, query and revealed rows in page state across form visits. Retain table expansion, pagination and existing actions. Handle loading, retry, empty catalogue, no matches and empty families separately. |
| 5 | `reference-data/RagaWheel.tsx`, `reference-data/RagaFamilyPanel.tsx`, `reference-data/raga-wheel.css` | Draw a responsive SVG with fixed five-degree sectors, upright labels and chakra and madhyama boundaries. Connect pointer selection and a native numbered selector to the same position. Show focus, announce selection and switch to compact labels based on available space. Present sourced names separately from the explicitly named catalogue family, scales and expandable children. |
| 6 | `reference-data/forms/RagaForm.tsx`, `src/pages/ReferenceData.tsx` | Initialise the form from `parentRagaId` and `nameNormalized`. Display parent names with valid IDs and preserve unresolved values for review. Retain existing save and delete handlers. On success invalidate the shared query, refresh counts and reconcile selection by ID. On cancel restore prior context. On failure retain the draft or show a refresh error as appropriate. |
| 7 | `src/pages/ReferenceData.test.tsx`, `e2e/tests/raga-wheel.spec.ts`, `e2e/raga-wheel.config.ts` | Exercise integrated navigation, search, comparison, keyboard and editor round trips. Use fixture responses and intercepted mutations in an isolated Playwright configuration without the shared import setup or cleanup. |

Document the new controls, comparison sources and unresolved cases in `application_documentation/05-frontend/admin-web/raga-wheel.md` and link it from the adjacent `README.md`. Keep this track and `conductor/tracks.md` current as proof is collected.

### Behaviour across views

- Retain position independently of the catalogue ID. Switching scheme changes comparison labels only. For a missing or conflicting slot, show its explanation and the relevant review records. Never choose a parent by array index or first match.
- Rank exact numbers and exact names first. Return typed results with scheme and family context. For a child at sorted index 20 or later, reveal the containing block of 20, expand that row and bring it into view. A search for an Asampūrṇa designation selects its position in comparison mode without constructing an editor target.
- After a save, re-evaluate the selected ID against the refreshed response. Follow a moved child to its new family or review group. Preserve the search text and explain when the edited record no longer matches. After deletion, clear stale selection and announce the change. Restore keyboard focus to the initiating control or the family selector.

### Risks and alternatives

| Risk | Decision |
|---|---|
| A comparison name may also be a catalogue janya or a distinct identity. This is the highest musicological risk. | Keep comparison records outside the catalogue ID index. Require attribution and show unresolved positions. Reject name-based joins, generated scales and copying the prototype into a verified dataset. |
| The current grid and loader can misreport totals or failures. | Replace parallel grouping logic with a single tested classification. Reuse the existing query cache instead of fetching a family per click or adding another backend projection. |
| The current form reads `parentRaga` and `normalizedName`, while the DTO uses different names. The DAL update skips null parent and number values. | Test the actual DTO round trip. Allow valid assignment and reassignment. Explain unsupported clearing or conversion before submission and prevent contradictory number-plus-parent writes. Explicit removal semantics would require separate API work. |
| Long names collide at narrow widths or high zoom. | Measure available space, switch to compact spokes and keep every full name reachable via the selector and Table. Avoid shrinking text until it becomes unreadable. |
| The editor unmounts the grid and the shared query can cache old records. | Store navigation in the page, invalidate after successful mutations and test stale, failed and delayed refreshes. Avoid changing query behaviour for other consumers. |

### Proof required before completion

1. Set `SANGITA_ALLOW_TEST_EDITS=1` for deliberate test additions. Run `make test-frontend` from the repository root. Cover the specification scenarios, including duplicate numbers, bad targets, self-links, absent scales, repeated svaras, same-name records, source gaps, the 20/21 boundary and count reconciliation.
2. In `modules/frontend/sangita-admin-web`, run `bun run typecheck`, `bunx --no-install eslint` with the changed TypeScript paths, and `bun run build`. Record failures and warnings separately.
3. Run `bunx --no-install playwright test --config=e2e/raga-wheel.config.ts` from that frontend directory. Test positions 1, 6, 7, 36, 37 and 72, keyboard and pointer parity, narrow touch layouts, light and dark themes, source display, a failed fetch and retry, save, cancel, deletion and an unrelated reference entity. Assert no mutation during exploration and no extra catalogue fetch per spoke.
4. Exercise the running application read-only at desktop and phone widths. Check the current counts against a read-only catalogue query. Search Balahamsa, reveal its recorded parent and all child pages, switch schemes at 1, inspect Unplaced and return through Table. Record any drift from the dated snapshot without changing fixtures to match live totals.
5. Run `make check-docs`, `make check-doc-impact` and `git diff --check` from the root. Record verification results here and compare the final diff against the plan. Update this plan alongside any justified deviation.

## Implementation Plan

- [x] Validate catalogue classification and search.
- [x] Validate comparison coverage and reference provenance.
- [x] Connect the shared catalogue query and preserve selection across views.
- [x] Deliver the accessible wheel, family panel, Table, Unplaced and Needs review.
- [x] Verify editor state, mutation boundaries and refresh behaviour.
- [x] Complete automated checks, read-only walkthrough, curator guide and review.

## Progress Log

- **2026-12-13** Seshadri accepted the plan. Started catalogue classification and search.
- **2026-12-13** Completed step 1 in `src/utils/ragaFamilies.ts` and its Vitest suite. Fixed a same-name search tie found during testing by sorting on catalogue ID. A read-only projection of all 1,013 local rows through the classifier matched independent SQL counts (72 parents, 884 direct janyas, 57 unplaced, 0 for review). Searching Balahamsa returned Bālahamsa under Harikāmbhōji at 28, with 104 children in the family.
- **2026-12-13** `make test-frontend` passed (171 tests including 13 new). Typecheck, changed-file ESLint and production build passed. Vite warned about a 608.80 kB chunk. Comparison sources, UI integration, editor and browser verification remain pending.
- **2026-12-13** `make check-doc-impact` and `git diff --check` passed. `make check-docs` reported five links to untracked files (TRACK-160, TRACK-161 and the Sangati guide). It passed with those paths included in a temporary Git index. The working index was unchanged.

- **2026-12-13** Implemented the shared query, explorer, wheel, family panel, responsive table, unplaced and review views, and editor reconciliation. Extracted navigation transitions to `src/utils/ragaNavigation.ts` to keep the component exports compatible with Fast Refresh. Existing numbered parents retain edit access only. No schema, seed, API or backend changes for this track.
- **2026-12-13** Compared the numbered table with the three English Pradarśinī volumes. Rāgāṅga Mālikā supplies context, not a complete list. All 72 modern names and 70 historical readings are provisional. Asampūrṇa 13 and 14 are pending musicological review. See the [curator guide](../../application_documentation/05-frontend/admin-web/raga-wheel.md).
- **2026-12-13** Final frontend verification passed 179 tests in 26 files, typecheck, changed-file ESLint and build (619.23 kB main bundle warning). With the local frontend running, `PLAYWRIGHT_CHANNEL=chrome bunx --no-install playwright test --config=e2e/raga-wheel.config.ts` passed all three isolated tests. Used installed Chrome. Fixture requests intercepted, including update and delete. Component tests covered create, failed save, delayed refresh, missing ID and retry.
- **2026-12-13** Read-only Chrome walkthrough at 1440×950 light and 375×950 dark matched the database counts (72/884/57). Balahamsa revealed Bālahamsa and recorded scales under 28. Reached all 104 children, compared position 1 and switched through Table and Unplaced. One catalogue GET per viewport, zero API writes, no horizontal overflow. Reviewed scope against the plan. `make check-doc-impact` and `git diff --check` passed. Link validation requires the new guides and tracks in the Git index and was checked with a temporary index.
