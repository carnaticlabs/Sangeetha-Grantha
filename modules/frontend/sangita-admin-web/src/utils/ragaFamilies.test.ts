import { describe, expect, it } from 'vitest';
import type { Raga } from '../types';
import { classifyRagas, searchRagas } from './ragaFamilies';

function row(id: string, fields: Partial<Raga> = {}): Raga {
    return { id, name: id, nameNormalized: id, createdAt: '', updatedAt: '', ...fields };
}

describe('classifyRagas', () => {
    it('keeps every position even with no records', () => {
        const families = classifyRagas([]);
        expect(families.slots.map(s => s.position)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
        expect(families.counts).toEqual({ parents: 0, janyas: 0, unplaced: 0, review: 0 });
    });

    it('resolves only direct IDs regardless of input order and counts a repeated ID once', () => {
        const parent = row('parent', { melakartaNumber: 72 });
        const child = row('child', { parentRagaId: parent.id });
        const families = classifyRagas([
            child, row('grandchild', { parentRagaId: child.id }), row('unplaced'),
            row('broken', { parentRagaId: 'absent' }), row('self', { parentRagaId: 'self' }),
            parent, { ...parent }, child,
        ]);
        expect(families.counts).toEqual({ parents: 1, janyas: 1, unplaced: 1, review: 3 });
        expect(families.byId.size).toBe(6);
        expect(families.slots[71]).toMatchObject({ parent, children: [child] });
        expect(families.unplaced.map(r => r.id)).toEqual(['unplaced']);
        expect(families.review.map(r => r.reasons)).toEqual([
            ['Missing parent'], ['Target is not a valid numbered parent'], ['Self-link'],
        ]);
    });

    it.each([0, -1, 1.5, 73, NaN])('flags invalid number %s', melakartaNumber => {
        const families = classifyRagas([row('invalid', { melakartaNumber })]);
        expect(families.review[0].reasons).toContain('Invalid mēḷakarta number');
        expect(families.counts.parents).toBe(0);
    });

    it('withholds disputed positions including claims by contradictory rows', () => {
        const families = classifyRagas([
            row('a', { melakartaNumber: 6 }), row('b', { melakartaNumber: 6 }),
            row('c', { melakartaNumber: 7 }), row('d', { melakartaNumber: 7, parentRagaId: 'e' }),
            row('e', { melakartaNumber: 8 }), row('f', { parentRagaId: 'a' }),
        ]);
        expect(families.counts).toEqual({ parents: 1, janyas: 0, unplaced: 0, review: 5 });
        expect(families.slots.slice(5, 8).map(s => s.parent?.id)).toEqual([undefined, undefined, 'e']);
        expect(families.slots[5].conflicts.map(c => c.raga.id)).toEqual(['a', 'b']);
        expect(families.slots[6].conflicts.map(c => c.raga.id)).toEqual(['c', 'd']);
        expect(families.byId.get('d')).toMatchObject({
            reasons: ['Both number and parent assigned', 'Duplicate mēḷakarta number'],
        });
    });

    it('flags both positions for inconsistent assignments of one ID', () => {
        const families = classifyRagas([36, 37].map(melakartaNumber => row('same', { melakartaNumber })));
        expect(families.review).toHaveLength(1);
        expect(families.slots.filter(s => s.conflicts.length).map(s => s.position)).toEqual([36, 37]);
    });

    it('uses IDs to break name ties and reveals the right page in a large family', () => {
        const children = Array.from({ length: 104 }, (_, i) =>
            row(String(i + 1).padStart(3, '0'), { name: 'Same', parentRagaId: 'p' }));
        const families = classifyRagas([...children].reverse().concat(row('p', { melakartaNumber: 28 })));
        expect(families.slots[27].children).toEqual(children);
        expect(families.byId.get('020')).toMatchObject({ page: 1 });
        expect(families.byId.get('021')).toMatchObject({ page: 2 });
        expect(families.byId.get('104')).toMatchObject({ page: 6 });
    });
});

describe('searchRagas', () => {
    const parent = row('p', { name: 'Harikāmbhōji', melakartaNumber: 28 });
    const child = Object.freeze(row('child', {
        parentRagaId: 'p', name: 'Bālahamsa', nameNormalized: 'bala_hamsa_alt', arohanam: 'S R R G', avarohanam: 'ஸ ந த',
    }));
    const families = classifyRagas([parent, child, row('partial', { name: 'A Balahamsa' }),
        row('other', { name: 'Bālahamsa' }), row('broken', { parentRagaId: 'missing' })]);

    it('ranks folded exact matches first and preserves distinct identities and scales', () => {
        const results = searchRagas(families, ' Balahamsa ');
        expect(results.map(r => r.kind)).toEqual(['janya', 'unplaced', 'unplaced']);
        expect(results[0]).toMatchObject({ position: 28, parent, raga: child });
        expect(searchRagas(families, 'Bala Hamsa Alt')).toEqual([results[0]]);
        expect(searchRagas(families, 'broken')[0].kind).toBe('review');
        expect(searchRagas(families, '  ')).toEqual([]);
    });

    it('matches only whole positions, including empty ones', () => {
        expect(searchRagas(families, '2')).toEqual([{ kind: 'position', position: 2 }]);
        expect(searchRagas(families, '28')).toEqual([{ kind: 'position', position: 28 }]);
        expect(searchRagas(families, '73')).toEqual([]);
    });

    it('keeps a comparison hit separate from a homonymous catalogue child', () => {
        const results = searchRagas(families, 'Balahamsa', [
            { scheme: 'Asampūrṇa', name: child.name, position: 1 },
        ]);
        expect(results).toContainEqual({ kind: 'comparison', scheme: 'Asampūrṇa', name: child.name, position: 1 });
        expect(families.byId.get(child.id)).toMatchObject({ position: 28, parent });
        expect(families.slots[0].children).toEqual([]);
    });
});
