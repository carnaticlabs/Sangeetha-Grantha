import { useReferenceData } from '../../hooks/useReferenceData';
import type { Queue } from '../../types/sangati';

interface Props {
  data?: Queue;
  params: URLSearchParams;
  selected: string;
  update: (changes: Record<string, string>) => void;
}
export function ReviewQueue({ data, params, selected, update }: Props) {
  const refs = useReferenceData();
  const page = Number(params.get('page') || 0);
  function filter(key: string, label: string, items: [string, string][]) {
    return (
      <select
        aria-label={label}
        value={params.get(key) || ''}
        onChange={(e) => update({ [key]: e.target.value, page: '', work: '' })}
      >
        <option value="">{label}</option>
        {items.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    );
  }
  return (
    <aside className="sg-panel space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="font-display text-xl">Review queue</h2>
        <span>{data?.total} works</span>
      </div>
      <input
        type="search"
        aria-label="Filter title"
        placeholder="Filter by title…"
        value={params.get('q') || ''}
        onChange={(e) => update({ q: e.target.value, page: '', work: '' })}
      />
      <details>
        <summary className="text-accent cursor-pointer font-semibold">Filter catalogue</summary>
        <div className="grid gap-2 mt-2">
          {filter(
            'composer',
            'All composers',
            refs.composers.map((c) => [c.id, c.name]),
          )}
          {filter(
            'raga',
            'All rāgas',
            refs.ragas.map((r) => [r.id, r.name]),
          )}
          {filter(
            'place',
            'All places',
            refs.temples.map((t) => [t.id, t.name || t.canonicalName || t.id]),
          )}
          {filter('evidence', 'All evidence', [
            ['text', 'Text clue'],
            ['place', 'Place clue'],
            ['none', 'No clues'],
          ])}
          {filter(
            'outcome',
            'All outcomes',
            [
              'PROPOSE',
              'VERIFY',
              'ADD',
              'REPLACE',
              'CLEAR',
              'DISPUTE',
              'DEFER',
              'INDETERMINATE',
              'INAPPLICABLE',
              'REJECT',
              'REVERSE',
            ].map((a) => [a, a]),
          )}
          {refs.error && <p>Some reference filters are unavailable.</p>}
          <button
            onClick={() =>
              update({
                composer: '',
                raga: '',
                place: '',
                q: '',
                outcome: '',
                evidence: '',
                page: '',
                work: '',
                status: 'ALL',
              })
            }
          >
            Reset filters
          </button>
        </div>
      </details>
      <div className="max-h-[54vh] overflow-auto">
        {data?.items.map((w) => (
          <button
            key={w.id}
            className="sg-work"
            aria-pressed={selected === w.id}
            onClick={() => update({ work: w.id })}
          >
            <span className="font-semibold">{w.title}</span>
            <span className="block text-ink-500 text-xs">
              {w.composer.name} · {w.ragas[0]?.name}
            </span>
            <span className="text-accent text-xs">{w.clues.join(' · ') || w.outcome || w.status}</span>
          </button>
        ))}
        {data?.total === 0 && <p>No works match these filters.</p>}
      </div>
      <div className="flex justify-between items-center">
        <button disabled={!page} onClick={() => update({ page: String(page - 1), work: '' })}>
          ← Prev
        </button>
        {page + 1} / {Math.max(1, Math.ceil((data?.total || 0) / 20))}
        <button
          disabled={(page + 1) * 20 >= (data?.total || 0)}
          onClick={() => update({ page: String(page + 1), work: '' })}
        >
          Next →
        </button>
      </div>
    </aside>
  );
}
