import { expect, it } from 'vitest';
import { chakra, comparison, indexReadings, label, madhyama, readings, schemes } from './melaComparison';

it('covers every numbered slot with a sourced provisional reading or explicit gap', () => {
    for (const scheme of schemes) {
        expect([...comparison[scheme].keys()]).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    }
    expect(label('Asampūrṇa', 1)).toBe('Kanakāmbari');
    expect(label('Asampūrṇa', 14)).toBe('Reference pending');
    expect(indexReadings([]).Sampūrṇa.size).toBe(0);
    expect(() => indexReadings([...readings, readings[0]])).toThrow();
    for (const patch of [{ position: 73 }, { position: 0 }, { locator: '' }, { title: '' }, { url: '' }, { name: '' }]) {
        expect(() => indexReadings([{ ...readings[0], ...patch }])).toThrow();
    }
});

it('keeps the six-position and madhyama boundaries', () => {
    expect([1, 6, 7, 36, 37, 72].map(chakra)).toEqual(['Indu', 'Indu', 'Netra', 'Ṛtu', 'Ṛṣi', 'Āditya']);
    expect(madhyama(36)).toBe('Śuddha madhyama');
    expect(madhyama(37)).toBe('Prati madhyama');
});
