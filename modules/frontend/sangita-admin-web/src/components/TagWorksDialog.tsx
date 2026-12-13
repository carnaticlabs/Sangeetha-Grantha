import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSangati } from '../hooks/useSangati';
import type { Tag } from '../types';
import type { Graph } from '../types/sangati';

export function TagWorksDialog({ tag, onClose }: { tag: Tag; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, setPage] = useState(0);
  const { data, error, isLoading, refetch } = useSangati<Graph>(
    '/neighbourhood/' + encodeURIComponent(tag.id) + '?page=' + page,
  );
  // Tags without published links have no node in the graph.
  const empty = data?.total === 0 || error?.message.startsWith('API Error 404:');
  const graphUrl = '/sangati?view=graph&focus=' + encodeURIComponent(tag.id);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="tag-works-title"
      onCancel={onClose}
      className="m-auto w-[min(46rem,94vw)] max-h-[85dvh] rounded-2xl border border-border-light bg-surface-light text-ink-900 shadow-xl backdrop:bg-black/40"
    >
      <header className="flex items-start justify-between gap-4 p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary-dark">
            Published krithis{data && ' · ' + data.total}
          </p>
          <h2 id="tag-works-title" className="font-display text-2xl mt-1">
            {tag.displayNameEn || tag.displayName}
          </h2>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="material-symbols-outlined rounded-lg p-2 hover:bg-cream-deep cursor-pointer"
        >
          close
        </button>
      </header>
      {isLoading && (
        <p role="status" className="p-5">
          Loading krithis…
        </p>
      )}
      {empty ? (
        <p className="p-5">No published krithis are linked to this tag.</p>
      ) : error ? (
        <p role="alert" className="p-5">
          Couldn’t load krithis.{' '}
          <button className="text-accent underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : (
        data && (
          <>
            <div className="overflow-auto max-h-[55dvh]">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-cream text-ink-600">
                  <tr>
                    {['Krithi', 'Rāga', 'Tāla'].map((label) => (
                      <th key={label} scope="col" className="px-4 py-3">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                  {data.edges.map(({ node, music = [] }) => (
                    <tr key={node.id} className="hover:bg-cream">
                      <td className="px-4 py-3">
                        <Link className="font-medium text-accent hover:underline" to={'/krithis/' + node.id}>
                          {node.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {music
                          .filter((n) => n.kind === 'raga')
                          .map((n) => n.name)
                          .join(' → ') || '—'}
                      </td>
                      <td className="px-4 py-3">{music.find((n) => n.kind === 'tala')?.name || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="flex flex-wrap items-center gap-3 border-t border-border-light p-5 text-sm">
              <Link className="mr-auto text-accent font-semibold hover:underline" to={graphUrl}>
                Explore in Sangati →
              </Link>
              {data.total > 9 && (
                <>
                  <button
                    className="cursor-pointer disabled:opacity-40"
                    disabled={!page}
                    onClick={() => setPage(page - 1)}
                  >
                    ← Previous
                  </button>
                  <span>
                    Page {page + 1} of {Math.ceil(data.total / 9)}
                  </span>
                  <button
                    className="cursor-pointer disabled:opacity-40"
                    disabled={(page + 1) * 9 >= data.total}
                    onClick={() => setPage(page + 1)}
                  >
                    Next →
                  </button>
                </>
              )}
            </footer>
          </>
        )
      )}
    </dialog>
  );
}
