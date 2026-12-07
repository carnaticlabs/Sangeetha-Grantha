| Metadata | Value |
|:---|:---|
| **Status** | Draft |
| **Version** | 0.1.0 |
| **Last Updated** | 2026-12-01 |
| **Author** | Sangeetha Grantha Team |
| **Document Type** | Feature design for review |

# Listen in Rasika — Carnatic raga, swara and composition recognition

---

A listener sings a phrase into their phone and asks, “Which raga does this sound like? Is there a composition I can look up?” Build the first release around that interaction. Return the estimated Sa, a readable account of the stable swaras, and up to three plausible ragas. Name a composition only when the phrase aligns with a specific passage in a published notation variant. An ālāpana can yield a useful raga result on its own.

The proposed first audience is the Rasika mobile listener. Start with short, single-melody clips, including singing and humming. Support recording a live phrase and choosing a recorded excerpt through the same analysis path. Continuous concert listening, simultaneous voices and multi-raga segmentation need separate evaluation. The two-sprint outcome is a feasibility decision and a working vertical slice on a curated repertoire.

## What the listener sees

1. **Listen** opens from discovery. Choose **Record a phrase** or **Choose an audio clip**. Suggest 15–20 seconds with a distinctive phrase. Let the listener select up to 30 seconds of a longer recording locally. Ask for microphone access on record, show elapsed time and offer stop, playback and discard. Permission denial leaves file selection available.
2. **Analyse** explains that the selected excerpt is uploaded temporarily. Sa defaults to automatic. A singer who knows their śruti can select kattai plus octave, enter Hz, or audition a reference Sa. Store the exact frequency separately from the rounded display label. One illustrative setting is 2 kattai, D3, approximately 146.83 Hz with A4 at 440 Hz.
3. **Results** shows Sa and how it was set, alternate raga names linked to their existing detail screens, and a time-ordered swara strip. Tapping a swara replays its interval from the local clip. Mark uncertain spans so a learner can hear where the estimate is tentative. Let the user correct Sa and explicitly reanalyse the local excerpt.
4. Show a composition card only when it can open a published detail page and identify the matching section. When only the raga is credible, offer **Browse compositions in this raga**. If the melody is unclear, suggest a quieter single-voice passage. If Sa alone is unclear, offer the tonic control first. Cancelling or going offline keeps local playback available while the clip remains open.

## Where it fits in the current app

| Boundary | Existing capability | Proposed change |
|---|---|---|
| Rasika | Shared Compose presentation and mobile-data catalogue client, with Android and iOS hosts | Put the listening state and results in shared UI. Use platform adapters for microphone, file picker, trimming, playback and permission handling. [Mobile architecture](../05-frontend/mobile/README.md) |
| Public catalogue | Ktor serves published krithi and raga details under the V2 catalogue contract | Keep these reads intact. Add a separately rate-limited recognition route. Ktor owns catalogue visibility, job lifecycle and the final response. [Catalogue routes](../../modules/backend/api/src/main/kotlin/com/sangita/grantha/backend/api/routes/RasikaCatalogueRoutes.kt) |
| Raga reference | Canonical raga identities and curated lakshana data | Map supported training labels to reviewed UUIDs. Use arohanam and avarohanam as evidence. Hold unresolved aliases for review. [Raga identity ADR](./decisions/ADR-017-raga-reference-entity-identity-resolution.md) |
| Notation | Ordered rows have a section, variant, swara text, optional sahitya and source reference. Variants distinguish SWARA and JATHI | Build a derived search index over eligible SWARA variants. Keep lyrics, jathi syllables and predicted transcriptions outside the index. [Notation schema](../../database/migrations/V06__notation-tables.sql) |
| Audio compute | The existing Python worker serves catalogue extraction | Add an isolated CPU worker with its own dependencies, resource limit and queue. Prototype as a CLI. Ktor can expose the same wire contract when the algorithm changes. [System architecture](./backend-system-design.md) |

Proposed request flow:

```mermaid
flowchart LR
  A[Rasika capture or file] --> B[Ktor recognition API]
  B --> C[Private temporary clip store]
  B --> D[PostgreSQL job record]
  E[Python analysis worker] -->|claim leased job through Ktor| B
  C -->|job-scoped read| E
  E -->|tonic, events, ranked raga IDs| B
  B --> F[Published notation index and local alignment]
  F --> B
  B -->|result with catalogue links| A
```

For the feasibility build, run the worker on demand in Compose and use a private expiring volume. A service-private object store can replace the volume when compute moves to separate hosts. A public FastAPI service, GPU fleet and dedicated search cluster add no capability required for the pilot.

## From pitch to a musical hypothesis

| Stage | Implementation and decision rule |
|---|---|
| Decode and qualify | Validate container and decoded duration. Downmix to mono for the baseline and resample per extractor. Use 44.1 kHz for the initial tonic experiment. Measure clipping, voiced duration and agreement across windows. Reject silence or a sustained drone alone before raga inference. |
| Find Sa | Benchmark Essentia TonicIndianArtMusic against a manual-Sa reference. Its output is Hz. Estimate reliability separately using window agreement and checks for octave and Sa/Pa confusion. Tune on short clips with and without drone. A manual setting takes precedence and carries its own provenance. [Estimator specification](https://essentia.upf.edu/reference/std_TonicIndianArtMusic.html) |
| Follow the lead melody | Start with pYIN on clean solo material, sampling the contour about every 10 ms. Preserve timestamps and voiced masks. For accompanied recordings, benchmark a predominant-melody extractor against annotated or isolated lead material. CREPE is a monophonic comparator. An extractor tracking violin or tambura can produce a smooth, confident contour for the wrong source. [CREPE project](https://github.com/marl/crepe) |
| Preserve gamaka | Compute signed cents as `1200 × log2(f0 / Sa)`. Keep this contour, register, direction and gaps during inference. Fold modulo 1200 only for pitch-class features. Estimate stable anchors with hysteresis and a minimum dwell time within each voiced span. Compare 120–150 ms median smoothing with lighter smoothing on manually marked kampita and slides. Retain excursion width and approach/departure direction for the raga model. |
| Represent swaras | Encode an anchor as pitch class 0–11, octave relative to Sa, start, duration and reliability. In ascending bin order use S, R1, R2/G1, R3/G2, G3, M1, M2, P, D1, D2/N1, D3/N2, N3. These are approximate centres. A shared pitch location can have multiple spellings. Resolve it only with adequate raga and phrase context. Keep alternatives otherwise. Gaps break transitions. |
| Rank ragas | Baseline A uses a duration-weighted 12-bin pitch distribution. Baseline B adds 144 ordered transition frequencies between anchors and trains a class-balanced random forest. Compare macro recall and calibration on identical held-out clips. If scale-sharing ragas remain confused, add direction, register, characteristic phrase contours and ornament features. Attribute score changes through ablation. |
| Use musical evidence | Apply small, validated penalties for repeated stable out-of-scale anchors. Allow vakra movement, anya swaras, pathantara differences and incomplete reference data. Shared scales, sparse clips and changing ragas can justify abstention. The database helper returns a distinct sorted token set and strips parenthetical material, so it cannot establish phrase order. [Lakshana helpers](../../database/migrations/V56__raga_lakshana_functions.sql) |

Calibrate candidate scores on held-out performances. Set independent thresholds for tonic reliability, raga ranking and composition alignment. Until calibrated, present ranks and reason codes. A strong catalogue match may supply additional evidence, but keep the acoustic raga ranking available so the two outputs can be evaluated independently.

## Composition retrieval and the coverage dependency

Measure coverage before promising identification. The following read-only query counts published works with at least one populated SWARA row. It gives an upper bound. Repeat by musical form, raga and section, then sample the rows for parseability, usable phrase length, source rights and correctness. The local database was unavailable during design review, so the number of eligible works is open.

```sql
SELECT count(*) AS published_works,
       count(*) FILTER (WHERE EXISTS (
           SELECT 1
           FROM krithi_notation_variants v
           JOIN krithi_notation_rows r ON r.notation_variant_id = v.id
           WHERE v.krithi_id = k.id AND v.notation_type = 'SWARA'
             AND trim(r.swara_text) <> ''
       )) AS works_with_swara_rows
FROM krithis k
WHERE k.workflow_state = 'published';
```

1. Parse eligible rows in section order within each variant. Preserve octave marks, repeats, rests and row offsets for explanation. Bare R/G/D/N may be unresolved. Use a reviewed raga-specific interpretation or mark the position ambiguous. Reject unsupported syntax with a counted reason. Never join fragments across variant or section boundaries.
2. Start with direct alignment on a small curated set. As it grows, build PostgreSQL postings keyed by tokeniser version and contiguous three- or four-anchor grams, pointing to variant, section and offset. Skip grams crossing rests. Weight uncommon grams more highly. If too few exact grams survive, try bounded direct alignment in the raga shortlist.
3. Join candidates through the ordered `krithi_ragas` relationship, including ragamalika works. Use raga rank as a soft prior and retain a bounded global gram shortlist to recover from a mistaken raga. Recheck publication at response time. Measure shortlist recall and size on the actual catalogue.
4. Re-rank with Smith–Waterman local alignment on ordered events. Score exact pitch/register matches, allow partial credit for ambiguous spelling, use gap penalties for sangati insertions, and down-weight uncertain anchors. Normalise duration ratios within a phrase when reference timing is available. Use contour DTW only for references with comparable time-series data. Collapse variants to the best passage per work.
5. Require a minimum aligned span, sufficient distinctive anchors and a margin over the next work, tuned on same-raga distractors and improvised passages. Return krithi, variant, section and both query and notation offsets. Rebuild affected index entries on edit, unpublish or deletion, keyed by source revision. Swap complete index versions atomically. Empty coverage produces raga browsing.

## Proposed wire contract and lifecycle

`POST /v2/recognitions` accepts multipart audio, optional `manualTonicHz`, and an idempotency key scoped to the caller. Return HTTP 202 with job ID, expiry and polling interval. Replay of the same payload and key resolves to the same job. A changed payload requires a fresh key. Pilot access uses an authenticated test cohort. Before anonymous use, introduce an opaque per-job access token and quotas. The public job UUID alone grants no access.

`GET /v2/recognitions/{id}` returns queued, processing, completed or failed with retry guidance. A completed job can contain partial musical evidence. `DELETE` on the same resource revokes access and schedules clip and result removal. Return 413 for oversized uploads, 415 for unsupported formats, 422 for invalid tonic/duration and 429 for exhausted quotas. Example completed result, abbreviated to a partial outcome:

```json
{
  "schemaVersion": 1,
  "id": "cf803efd-1cfd-4b89-9e8e-fa471200d431",
  "state": "completed",
  "audioDurationMs": 15200,
  "engineVersion": "pilot.1",
  "tonic": {"hz": 146.83, "source": "manual", "display": "2 kattai (D3)"},
  "swaraEvents": [
    {"startMs": 180, "durationMs": 420, "pitchClass": 0, "octave": 0, "labels": ["S"]},
    {"startMs": 650, "durationMs": 310, "pitchClass": 2, "octave": 0, "labels": ["R2", "G1"]}
  ],
  "ragaCandidates": [],
  "compositionCandidates": [],
  "reasonCodes": ["INSUFFICIENT_MELODIC_EVIDENCE"]
}
```

Each raga candidate carries canonical raga ID, display name, rank and optional calibrated probability. Each composition candidate carries krithi ID, display title, section ID, variant ID, aligned query interval, notation row range and alignment score. Return missing tonic as null with a reason. Generate grams from timed events internally so the API has a single authoritative sequence. Keep wire fixtures in shared domain and validate Python output against them.

Ktor streams bounded uploads into private storage, commits job metadata and audit record together, and acknowledges after durable acceptance. Clean up orphan uploads on a failed commit or expiry. Workers claim via an internal authenticated Ktor endpoint with a lease and attempt number. Accept completion only from the current lease on an active job. Retry transient failure within a bounded attempt budget. A cancelled or expired job cannot be revived by a late worker. Persist new tables through Flyway and use the existing DAL transaction and audit conventions. [Project architecture rules](../../CLAUDE.md)

## Pilot data, evaluation and release decisions

Saraga lists 249 Carnatic recordings with a mixture of source annotations and derived pitch and tonic. Audit the actual release for usable recordings per raga, artist, repertoire and annotation type before choosing the supported classes. Aim for 15–20 ragas only if independent held-out examples exist. Use manually checked tonic and phrase references for scoring. A model agreeing with another extractor on its own derived labels is weak validation. Record dataset release, consent or licence, label mapping, split manifest, dependency versions and model digest. Clear deployment rights for audio, annotations, libraries and model weights individually. [Saraga inventory](https://mtg.github.io/saraga/organization.html) · [Dataset access](https://mtg.github.io/saraga/access.html) · [Saraga release](https://zenodo.org/records/1256127) · [Essentia licensing](https://essentia.upf.edu/licensing_information.html)

Build a second, consented phone-recorded set reviewed by a Carnatic musician. Include the same phrase sung at different Sa and tempi, two compositions in the same raga, shared-scale ragas, oscillating notes, silence, drone, violin doubling, ālāpana, unsupported ragas and ragamalika transitions. Keep all windows, stems and augmentations of one performance in one partition. Hold artists out of the main test and include a composition-disjoint raga test. For composition retrieval, the score can be in the index, but the query must be an independent rendition. Freeze thresholds before the final test.

| Decision | Proposed pilot gate, to agree before collecting test results |
|---|---|
| Show automatic Sa | At least 90% within ±50 cents on independently labelled clean clips. Count octave errors separately and abstentions in the denominator. |
| Show swara strip | Stable-anchor pitch-class F1 at least 0.80 with onset tolerance ±100 ms on musician-marked solo phrases. Report register errors, ambiguous labels and gamaka-boundary failures separately. |
| Show raga candidates | Macro top-three recall at least 0.80 across supported ragas on held-out clean phrases, counting abstentions as misses. Report top-one recall, per-raga confusion and false confident outputs on unsupported clips. |
| Enable composition cards | At least 90% precision among displayed cards on independent renditions and at most 5% false cards on improvisation and out-of-index clips. Report recall over all eligible queries, displayed-card rate and published catalogue coverage alongside precision. |
| Enable a wider cohort | Proposed p95 within 10 seconds after upload for a 20-second clip at five concurrent jobs on a documented CPU allocation. Record queue time, inference time, CPU-seconds per clip and storage expiry failures. Verify mobile cancellation and authorisation on both platforms. |

Report sample counts and confidence intervals by input type. A small or underrepresented subgroup remains experimental even if the pooled metric passes. Compare automatic and manual tonic runs on identical audio to see whether the bottleneck is Sa or downstream recognition.

## Delivery sequence and operating limits

| Stage | Work and owner | Exit evidence |
|---|---|---|
| Sprint 1 — feasibility | Audio engineer builds file-to-JSON CLI, compares tonic and pitch methods, benchmarks on a named CPU. Catalogue engineer runs the coverage audit. Music reviewer checks anchor boundaries and selects distinctive and ambiguous test phrases. | Replayable fixtures, coverage by form/raga, error examples and a short recording demo. Decide supported input types and whether a notation pilot is viable. |
| Sprint 2 — vertical slice | ML engineer trains and evaluates both raga baselines. Backend engineer connects the pilot worker and curated matcher. Mobile engineer wires record, upload, tonic correction and result navigation behind a cohort flag. | One clean phrase from phone to catalogue detail, one raga-only result and one honest abstention. Record metrics and gaps against the gates. |
| After the pilot | Expand repertoire and accompanied recordings only where musician review and held-out results support them. Measure mobile network cost and latency before considering on-device inference or streaming. | Release raga and composition capabilities independently. Pin the prior model/index pair for rollback. |

Proposed input limits are 5–30 seconds and 8 MiB, with WAV/PCM and M4A/AAC as the initial codec tests. Bound decoded samples, channel count, worker memory and execution time. Sandbox decoding, cap concurrent jobs per caller and apply back-pressure before accepting uploads. Delete raw audio after processing, with a one-hour hard expiry for abandoned or failed jobs. Expire results after 24 hours. Keep clips out of backups, logs and training by default. Record aggregate timing, failure stage, abstention reason, model/index version and deletion lag. Use an operational alert for stuck leases or overdue deletion. Disable new submissions with a flag while existing catalogue browsing continues.

The first product review should use three recordings the intended listener chooses: a clearly sung composition, a characteristic improvised phrase and a difficult accompanied excerpt. Ask which answer she wanted from each, whether the swara strip helped, and whether she would prefer to supply Sa herself. Those answers determine whether the next investment belongs in teaching feedback, broader raga coverage or composition retrieval.
