import type { Raga } from '../types';

export const JANYAS_PER_PAGE = 20;

export interface FamilySlot {
    position: number;
    parent?: Raga;
    children: Raga[];
    conflicts: ReviewEntry[];
}

export interface ReviewEntry {
    raga: Raga;
    reasons: string[];
}

export type CatalogueEntry =
    | { kind: 'parent'; raga: Raga; position: number }
    | { kind: 'janya'; raga: Raga; position: number; parent: Raga; page: number }
    | { kind: 'unplaced'; raga: Raga }
    | ({ kind: 'review' } & ReviewEntry);

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
function byName(a: Raga, b: Raga) {
    return collator.compare(a.name, b.name) || a.id.localeCompare(b.id, 'en');
}

function validPosition(n: number) {
    return Number.isInteger(n) && n >= 1 && n <= 72;
}

export function classifyRagas(rows: readonly Raga[]) {
    const slots: FamilySlot[] = Array.from({ length: 72 }, (_, i) => ({
        position: i + 1, children: [], conflicts: [],
    }));
    const records = new Map<string, Raga>();
    const conflictingIds = new Set<string>();
    const claims = new Map<number, Set<string>>();

    // Even an invalid parent-plus-number row can make a position ambiguous.
    for (const row of rows) {
        const previous = records.get(row.id);
        if (!previous) records.set(row.id, row);
        else if ((previous.melakartaNumber ?? null) !== (row.melakartaNumber ?? null)
            || (previous.parentRagaId ?? null) !== (row.parentRagaId ?? null)) {
            conflictingIds.add(row.id);
        }
        const n = row.melakartaNumber;
        if (n == null || !validPosition(n)) continue;
        const ids = claims.get(n) ?? new Set<string>();
        ids.add(row.id);
        claims.set(n, ids);
    }

    const parents = new Map<string, FamilySlot>();
    const byId = new Map<string, CatalogueEntry>();
    const review: ReviewEntry[] = [];
    const unplaced: Raga[] = [];
    function flag(raga: Raga, reasons: string[]) {
        const entry = { kind: 'review' as const, raga, reasons };
        review.push(entry);
        byId.set(raga.id, entry);
    }

    for (const raga of records.values()) {
        const n = raga.melakartaNumber;
        const reasons: string[] = [];
        if (conflictingIds.has(raga.id)) reasons.push('Conflicting assignments for the same ID');
        if (raga.parentRagaId === raga.id) reasons.push('Self-link');
        if (n != null) {
            if (!validPosition(n)) reasons.push('Invalid mēḷakarta number');
            if (raga.parentRagaId != null) reasons.push('Both number and parent assigned');
            if ((claims.get(n)?.size ?? 0) > 1) reasons.push('Duplicate mēḷakarta number');
        }
        if (reasons.length) flag(raga, reasons);
        else if (n != null) {
            const slot = slots[n - 1];
            slot.parent = raga;
            parents.set(raga.id, slot);
            byId.set(raga.id, { kind: 'parent', raga, position: n });
        }
    }

    for (const [n, ids] of claims) {
        for (const id of ids) {
            const entry = byId.get(id);
            if (entry?.kind === 'review') slots[n - 1].conflicts.push(entry);
        }
    }

    for (const raga of records.values()) {
        if (byId.has(raga.id)) continue;
        const id = raga.parentRagaId;
        if (id == null) {
            unplaced.push(raga);
            byId.set(raga.id, { kind: 'unplaced', raga });
        } else {
            const slot = parents.get(id);
            if (slot) slot.children.push(raga);
            else flag(raga, [records.has(id) ? 'Target is not a valid numbered parent' : 'Missing parent']);
        }
    }

    let janyas = 0;
    for (const { parent, position, children } of slots) {
        if (!parent) continue;
        janyas += children.length;
        children.sort(byName).forEach((raga, index) => {
            byId.set(raga.id, {
                kind: 'janya', raga, parent, position, page: Math.floor(index / JANYAS_PER_PAGE) + 1,
            });
        });
    }
    unplaced.sort(byName);
    review.sort((a, b) => byName(a.raga, b.raga));
    return {
        slots, byId, unplaced, review,
        counts: { parents: parents.size, janyas, unplaced: unplaced.length, review: review.length },
    };
}

export type RagaFamilies = ReturnType<typeof classifyRagas>;

// Comparison names navigate to positions only. They never enter the catalogue ID index.
export interface ComparisonName {
    scheme: 'Sampūrṇa' | 'Asampūrṇa';
    position: number;
    name: string;
}

export type RagaSearchResult = CatalogueEntry
    | { kind: 'position'; position: number }
    | ({ kind: 'comparison' } & ComparisonName);

function fold(value: string) {
    // Strip accents on Latin letters only. Indic vowel signs are significant.
    return value.normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
        .toLowerCase().replace(/[\s_-]+/g, '');
}

export function searchRagas(families: RagaFamilies, query: string, comparisons: readonly ComparisonName[] = []): RagaSearchResult[] {
    const input = query.trim();
    if (/^\d+$/.test(input)) {
        const position = Number(input);
        return validPosition(position) ? [{ kind: 'position', position }] : [];
    }
    const term = fold(input);
    if (!term) return [];

    const matches: { result: RagaSearchResult; exact: boolean; name: string }[] = [];
    function match(result: RagaSearchResult, name: string, normalized?: string) {
        const keys = [fold(name), fold(normalized ?? '')];
        if (keys.some(key => key.includes(term))) {
            matches.push({ result, name, exact: keys.includes(term) });
        }
    }
    for (const entry of families.byId.values()) {
        match(entry, entry.raga.name, entry.raga.nameNormalized);
    }
    for (const { scheme, position, name } of comparisons) {
        match({ kind: 'comparison', scheme, position, name }, name);
    }
    return matches.sort((a, b) => Number(b.exact) - Number(a.exact)
        || collator.compare(a.name, b.name)
        || ('raga' in a.result && 'raga' in b.result
            ? a.result.raga.id.localeCompare(b.result.raga.id, 'en') : 0)
    ).map(item => item.result);
}
