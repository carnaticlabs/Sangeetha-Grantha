import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Detail } from '../../types/sangati';

interface Props {
  detail: Detail;
  selected: string;
  onCite: (id: string) => void;
}
export function EvidenceInspector({ detail, selected, onCite }: Props) {
  const { work, evidence, history, deities } = detail;
  const [script, setScript] = useState('latin');
  const lyrics = evidence.filter((e) => e.content);
  const scripts = [...new Set(lyrics.map((e) => e.label.split(' · ')[1]))];
  const name = (id?: string) => deities.find((d) => d.id === id)?.name ?? 'Unassigned';
  return (
    <div className="space-y-4 min-w-0">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-display text-2xl">Evidence</h2>
        <Link className="text-accent" to={'/krithis/' + work.id}>
          Open editor →
        </Link>
      </div>
      <div className="sg-clues">
        <small>Review clues · unverified</small>
        {work.clues.join(' · ') || 'No automatic clues. Review the text and sources.'}
        <p className="text-ink-500 mt-1">
          A mention or temple association alone does not establish a dedication.
        </p>
      </div>
      {scripts.length > 0 && (
        <select
          aria-label="Script"
          value={scripts.includes(script) ? script : scripts[0]}
          onChange={(e) => setScript(e.target.value)}
        >
          {scripts.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      )}
      {lyrics
        .filter((e) => e.label.split(' · ')[1] === (scripts.includes(script) ? script : scripts[0]))
        .map((e) => (
          <article key={e.anchor} className="border-b border-border-light pb-3">
            <div className="flex justify-between items-center">
              <small>{e.label}</small>
              <button aria-pressed={e.anchor === selected} onClick={() => onCite(e.anchor)}>
                {e.anchor === selected ? 'Passage cited ✓' : 'Cite passage'}
              </button>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed text-base">
              {e.content
                ?.split(/(\b(?:rAma|kRshNa|Siva|kAmAkshi|kAmAkshI|gaNapatau|gaNapatiM)\b)/g)
                .map((piece, i) => (i % 2 ? <mark key={i}>{piece}</mark> : piece))}
            </p>
          </article>
        ))}
      {!lyrics.length && <p>No lyric sections available.</p>}
      <small>Work sources</small>
      {evidence
        .filter((e) => e.url)
        .map((e) => (
          <div className="flex flex-wrap gap-1 items-center" key={e.anchor}>
            {e.url && /^https?:\/\//i.test(e.url) ? (
              <a
                href={e.url}
                className="text-accent underline flex-1 break-all"
                target="_blank"
                rel="noopener noreferrer"
              >
                {e.url}
              </a>
            ) : (
              e.label
            )}
            <button aria-pressed={e.anchor === selected} onClick={() => onCite(e.anchor)}>
              {e.anchor === selected ? 'Source cited ✓' : 'Cite source'}
            </button>
          </div>
        ))}
      {!evidence.some((e) => e.url) && <p>No source recorded.</p>}
      <h3 className="font-display text-xl">Decision history · {history.length}</h3>
      {history.map((h) => (
        <article key={h.id} className="border-l-2 border-gold pl-3">
          <small>
            {h.action} · {h.actor}
          </small>
          {new Date(h.date).toLocaleString()}
          <p>
            {name(h.before)} → {name(h.after)}
          </p>
          {h.candidate && <p>Candidate · {name(h.candidate)}</p>}
          {h.clue && <p>{h.clue}</p>}
          <p>{h.reason}</p>
          {h.anchor && (
            <p>
              {evidence.find((e) => e.anchor === h.anchor)?.url ||
                evidence.find((e) => e.anchor === h.anchor)?.label ||
                'Original evidence unavailable'}
            </p>
          )}
          {h.locator && (
            <blockquote>
              {h.locator} · “{h.excerpt}”
            </blockquote>
          )}
        </article>
      ))}
    </div>
  );
}
