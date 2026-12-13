| Metadata | Value |
|:---|:---|
| **Status** | Active |
| **Version** | 1.4.0 |
| **Last Updated** | 2026-12-13 |
| **Author** | Sangeetha Grantha Team |

# Sangati curator guide

---

Sign in as an active administrator and select **Sangati**. The queue opens on published works with an unresolved deity gap. Drafts remain in the existing editor.

## Explore

Choose **Explore graph** or a reference chip on a work. Search by title, musical form, composer, rāga, tāla, deity, place or locality. A composer branches into works, each with its recorded rāgas and tāla. Select a teal rāga or violet tāla to explore its repertoire. Hover or focus a node to highlight the connected branches. For rāgamālikas, scroll the numbered rāga nodes or choose List to see the full sequence. Graph and List remain available at all widths. Narrow screens show a vertical graph. Select a node to follow it. Switch to **List** to read edge labels and ordered occurrences.

### Trace a path

Open a starting node and select **Trace a path**. Search for a different destination and choose a result, or select a visible node. Press Escape to cancel. Sangati shows one shortest route by number of catalogue links. For example, Bālahamsa → daNDamu → Tyagaraja connects the rāga to the composer through a krithi. Select a step to explore it or choose **Exit path** to return to the start. The search stops after examining 25,000 edges and reports when that limit prevents a result.

A route shows catalogue associations. It cannot establish influence, travel or authorship beyond the listed edges.

### Explore from Tags

Select a tag name in **Tags** to see its published krithis, ordered rāgas and tālas. Choose a title to open the editor or **Explore in Sangati** to see the collection graph. Press Escape to return to the tags table. To explore Navagraha, search for **Navagraha Krithis** in Sangati or open that tag.

### Collections and keywords

Search for **PanchaBhuta** or **Pañcabhūta**. Select **Pancha Bhuta Sthala Krithis** to see the five published members, or choose **jambU patE** directly. Its **Indexed · Element** node opens works sharing **Appu**. Search results explain which term matched each work. Extra terms appear below the map when they fall outside the current page.

Reviewed collections require a reviewed catalogue assignment and matching membership. Tags come from catalogue assignments. Indexed keywords come from structured composition overview headers and can lag catalogue edits until reindexing. A path through a shared keyword gives a research lead. It does not verify a deity dedication.

## Review

**Cite passage** fills the section reference and copies the original text into Review dedication. Shorten the excerpt to the relevant words. For sections longer than 2,000 characters, copy the specific passage manually. **Cite source** attaches the source URL. Supply a precise locator and excerpt from the source. A new citation replaces the previous one while retaining the proposed deity and reason. Review the new preview before confirming.

Evidence attached to **Propose** supports a suggestion only. **Add** and **Replace** use the verification checkbox. Clear and reversal decisions do not accept citations.

1. Choose a work from the queue or use **Review deity in Sangati** in a published work's metadata. Filters narrow the pool. Counts describe that pool before the selected status and outcome.
2. Compare the text with alternate scripts and linked sources. A highlighted word may describe someone other than the addressee. A place's primary deity may differ from the subject of a work.
3. Use **Propose** to record a candidate without changing publication. Use **Reject** for an unhelpful clue, **Dispute** for a questionable association or **Defer** to return later. Use **Indeterminate** or **Inapplicable** to close an unresolved gap without assigning a deity. Inspect history for earlier decisions.
4. **Add**, **Replace** and **Clear** affect the published deity immediately upon confirmation. Check the target and before/after preview. **Verify** requires a specific passage or source locator, excerpt and explanation. For a lyric, copy the original spelling exactly. Verification never follows from a word match alone.
5. On a conflict reload the record and compare the draft against current evidence. To undo the latest eligible link decision, choose **Reverse last link decision** and explain why. Review any restored attribution again. Other open editor tabs refresh the deity field after a decision. Reload if the browser does not support BroadcastChannel.

If the evidence has changed or disappeared, read the new passage and verify again. The original locator and excerpt remain in history. A changed remote page can only be detected after refreshing local evidence.

For parentage and scales, use the [rāga wheel](./raga-wheel.md). A rāga may have a catalogue family even when it has no published works in Sangati.

[Decision contract](../../03-api/api-contract.md#sangati-curator-graph-track-160) · [Schema](../../04-database/schema.md#sangati-track-160-v71) · [Implementation evidence](../../10-implementations/track-160-sangati.md)
