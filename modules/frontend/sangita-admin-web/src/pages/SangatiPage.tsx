import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSangati } from '../hooks/useSangati';
import { nodeLabel } from '../components/sangati/nodes';
import { ConnectionGraph } from '../components/sangati/ConnectionGraph';
import { ReviewQueue } from '../components/sangati/ReviewQueue';
import { EvidenceInspector } from '../components/sangati/EvidenceInspector';
import { DecisionDialog } from '../components/sangati/DecisionDialog';
import type { Queue, Detail, Graph, NodeRef, Decision } from '../types/sangati';
import './sangati.css';

type Update = (changes: Record<string, string>) => void;
function Failure({ error }: { error: Error }) {
  return (
    <p role="alert" className="sg-clues">
      {/40[13]/.test(error.message) ? (
        <Link to="/login">Sign in as an administrator to explore Sangati →</Link>
      ) : (
        error.message
      )}
    </p>
  );
}

function Explorer({ params, update, focus }: { params: URLSearchParams; update: Update; focus: string }) {
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(0);
  const [trace, setTrace] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const to = params.get('to');
  const orbit = Number(params.get('orbit') || 0);
  const graph = useSangati<Graph>(
    to
      ? '/path?' + new URLSearchParams({ from: focus, to })
      : '/neighbourhood/' + encodeURIComponent(focus) + '?page=' + orbit,
    !!focus,
  );
  const matches = useSangati<NodeRef[]>(
    '/search?' + new URLSearchParams({ q: term, page: String(page) }),
    !!term.trim(),
  );
  const results = matches.data?.filter((node) => !trace || node.id !== focus);
  function cancelTrace() {
    setTrace(false);
    setTerm('');
    setPage(0);
  }
  function choose(node: NodeRef) {
    if (trace && focus === node.id) return;
    if (trace) update({ focus, to: node.id });
    else update({ focus: node.id, work: node.kind === 'work' ? node.id : '', orbit: '', to: '' });
    cancelTrace();
  }
  return (
    <div
      className="sg-panel space-y-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && (term || trace)) {
          e.preventDefault();
          cancelTrace();
          search.current?.focus();
        }
      }}
    >
      <div className="flex flex-wrap gap-2">
        <input
          ref={search}
          aria-describedby={trace ? 'sg-trace-help' : undefined}
          className="flex-1 min-w-40"
          type="search"
          value={term}
          aria-label="Search graph"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results?.[0]) choose(results[0]);
          }}
          placeholder={trace ? 'Choose a destination…' : 'Search the graph by name, tag or keyword…'}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(0);
          }}
        />
        {to ? (
          <button
            onClick={() => {
              cancelTrace();
              update({ to: '' });
            }}
          >
            Exit path
          </button>
        ) : (
          <button
            disabled={!graph.data}
            aria-pressed={trace}
            title={
              trace ? 'Return to normal graph navigation' : 'Find the shortest connection to another entry'
            }
            onClick={() => {
              if (trace) cancelTrace();
              else {
                setTrace(true);
                search.current?.focus();
              }
            }}
          >
            {trace ? 'Cancel path' : 'Trace a path'}
          </button>
        )}
      </div>
      {trace && (
        <p id="sg-trace-help" role="status" className="sg-clues">
          <strong>Starting from {graph.data?.focus.name}.</strong> Search for a destination or select a node
          below to see the shortest connection. Press Esc to cancel.
        </p>
      )}
      {term.trim() && (
        <div className="max-h-64 overflow-auto">
          {matches.isLoading && 'Searching…'}
          {matches.error && <Failure error={matches.error} />}
          {results?.map((n) => (
            <button key={n.id} className="sg-work" onClick={() => choose(n)}>
              <strong>{n.name}</strong> · {nodeLabel(n)}{' '}
              {n.kind !== 'keyword' && n.kind !== 'cycle' && n.context}
              {n.matchedBy && <span className="block text-sm text-ink-500">{n.matchedBy}</span>}
            </button>
          ))}
          {results?.length === 0 &&
            (matches.data?.length
              ? 'This is the starting point. Choose a different destination.'
              : 'No matches')}
          {page > 0 && <button onClick={() => setPage(page - 1)}>Previous results</button>}
          {matches.data?.length === 20 && <button onClick={() => setPage(page + 1)}>More results</button>}
        </div>
      )}
      {graph.error && <Failure error={graph.error} />}
      {graph.isLoading && (to ? 'Finding the shortest connection…' : 'Loading connections…')}
      {graph.data && (
        <>
          <ConnectionGraph
            graph={graph.data}
            onFocus={choose}
            path={!!to}
            controls={
              <>
                {graph.data.focus.kind === 'work' && (
                  <button className="sg-primary" onClick={() => update({ view: '', work: focus })}>
                    Review work
                  </button>
                )}
                {!to && (
                  <>
                    <button
                      aria-label="Previous connections"
                      disabled={!orbit}
                      onClick={() => update({ orbit: String(orbit - 1) })}
                    >
                      ←
                    </button>
                    {graph.data.total} links · Page {orbit + 1}
                    <button
                      aria-label="Next connections"
                      disabled={(orbit + 1) * 9 >= graph.data.total}
                      onClick={() => update({ orbit: String(orbit + 1) })}
                    >
                      →
                    </button>
                  </>
                )}
                <button onClick={() => window.history.back()}>Back</button>
              </>
            }
          />
        </>
      )}
    </div>
  );
}

function Review({ detail, reload, saved }: { detail: Detail; reload: () => void; saved: () => void }) {
  const [citation, setCitation] = useState({ anchor: '', locator: '', excerpt: '' });
  const [preview, setPreview] = useState<Decision>();
  const removeCitation = () => {
    setCitation({ anchor: '', locator: '', excerpt: '' });
    setVerify(false);
  };
  const [verify, setVerify] = useState(false);
  const [revision, setRevision] = useState(0);
  return (
    <div className="sg-split">
      <article className="sg-panel">
        <EvidenceInspector
          detail={detail}
          selected={citation.anchor}
          onCite={(id) => {
            const entry = detail.evidence.find((e) => e.anchor === id);
            if (!entry) return;
            setPreview(undefined);
            if (citation.anchor !== id) {
              setCitation({
                anchor: id,
                locator: entry.content || entry.label.includes(' · ') ? entry.label : '',
                excerpt: entry.content && entry.content.length <= 2000 ? entry.content : '',
              });
            }
            setVerify(true);
            requestAnimationFrame(() => {
              const field = document.getElementById('sg-citation') ?? document.getElementById('sg-decision');
              field?.focus({ preventScroll: true });
              field?.scrollIntoView({ block: 'center' });
            });
          }}
        />
      </article>
      <article className="sg-panel" id="sg-decision" tabIndex={-1}>
        <DecisionDialog
          key={revision}
          verify={verify}
          setVerify={setVerify}
          detail={detail}
          citation={citation}
          setCitation={setCitation}
          preview={preview}
          setPreview={setPreview}
          removeCitation={removeCitation}
          onReload={reload}
          onSaved={() => {
            setRevision((v) => v + 1);
            setPreview(undefined);
            removeCitation();
            saved();
          }}
        />
      </article>
    </div>
  );
}

export default function SangatiPage() {
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState('');
  const explore = params.get('view') === 'graph';
  const status = params.get('status') || 'OPEN';
  const filter = new URLSearchParams(params);
  for (const key of ['view', 'work', 'to', 'focus', 'orbit']) filter.delete(key);
  if (status === 'ALL') filter.delete('status');
  else filter.set('status', status);
  const queue = useSangati<Queue>('/queue?' + filter);
  const work = params.get('work') || queue.data?.items[0]?.id || '';
  const detail = useSangati<Detail>('/works/' + encodeURIComponent(work), !!work && !explore);
  const update: Update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes))
      if (v) next.set(k, v);
      else next.delete(k);
    setParams(next, { replace: 'q' in changes });
    setNotice('');
  };
  const w = detail.data?.work;
  const counts = queue.data?.counts;
  const focus = params.get('focus') || work;
  return (
    <div className="sangati space-y-5">
      <header className="flex flex-wrap justify-between gap-3 items-center">
        <div>
          <small>Catalogue connections</small>
          <h1 className="font-display text-4xl">Sangati</h1>
        </div>
        <div className="flex gap-2">
          <button aria-pressed={!explore} onClick={() => update({ view: '' })}>
            Review deities
          </button>
          <button
            aria-pressed={explore}
            onClick={() => update({ view: 'graph', focus: work, orbit: '', to: '' })}
          >
            Explore graph
          </button>
        </div>
      </header>
      {queue.error && <Failure error={queue.error} />}
      {!explore && (
        <>
          <div className="flex flex-wrap gap-2">
            {Object.entries({
              OPEN: 'Open gaps',
              MISSING: 'Missing',
              RECORDED: 'Recorded',
              VERIFIED: 'Verified',
              DISPUTED: 'Disputed',
              STALE: 'Stale',
              ALL: 'All works',
            }).map(([k, label]) => (
              <button
                key={k}
                aria-pressed={status === k}
                onClick={() => update({ status: k, page: '', work: '' })}
              >
                {label} <b>{counts ? (counts[k] ?? 0) : '–'}</b>
              </button>
            ))}
          </div>
          {counts && (
            <p className="text-ink-500">
              {counts.LINKED} of {counts.ALL} works linked · {counts.DEFER} deferred · {counts.REVIEWED}{' '}
              reviewed without a dedication
            </p>
          )}
        </>
      )}
      {notice && (
        <p role="status" className="sg-clues">
          {notice}
        </p>
      )}
      {explore ? (
        <Explorer
          key={focus + '/' + (params.get('to') || '')}
          params={params}
          update={update}
          focus={focus}
        />
      ) : (
        <div className="sg-layout">
          <ReviewQueue data={queue.data} selected={work} params={params} update={update} />
          <div className="space-y-4 min-w-0">
            {(queue.isLoading || detail.isLoading) && <p>Reading catalogue…</p>}
            {detail.error && <Failure error={detail.error} />}
            {w && detail.data && (
              <>
                <div className="sg-panel">
                  <small>
                    {w.form} · {w.status} {w.outcome && ' · ' + w.outcome}
                  </small>
                  {queue.data && !queue.data.items.some((item) => item.id === w.id) && (
                    <p className="text-ink-500 text-xs">Viewing a work outside this queue page.</p>
                  )}
                  <h2 className="text-3xl font-display my-2">{w.title}</h2>
                  <p>
                    {[w.composer, ...w.ragas, w.tala, w.place, w.deity]
                      .filter((n): n is NodeRef => !!n)
                      .map((n, i) => (
                        <button
                          key={i}
                          className="mr-1 mb-1"
                          title={'Explore ' + n.kind}
                          onClick={() => update({ view: 'graph', focus: n.id, orbit: '', to: '' })}
                        >
                          {n.name} ↗
                        </button>
                      ))}
                  </p>
                </div>
                <Review
                  key={w.id}
                  detail={detail.data}
                  reload={() => void detail.refetch()}
                  saved={() => {
                    const items = queue.data?.items || [];
                    const index = items.findIndex((item) => item.id === w.id);
                    const next = items[index + 1] || items[index - 1];
                    if (index >= 0)
                      update({
                        work: next?.id || '',
                        ...(!next && params.get('page')
                          ? { page: String(Math.max(0, Number(params.get('page')) - 1)) }
                          : {}),
                      });
                    setNotice('Decision saved for ' + w.title + '.');
                  }}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
