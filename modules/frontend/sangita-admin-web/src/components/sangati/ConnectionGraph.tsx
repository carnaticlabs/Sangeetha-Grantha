import { kinds, nodeLabel } from './nodes';
import { useState, type ReactNode } from 'react';
import type { Graph, NodeRef } from '../../types/sangati';

interface Props {
  graph: Graph;
  controls: ReactNode;
  onFocus: (node: NodeRef) => void;
  path: boolean;
}

function NodeName({ node, position, count }: { node: NodeRef; position?: number; count?: number }) {
  return (
    <>
      <span className="material-symbols-outlined sg-symbol" aria-hidden="true">
        {kinds[node.kind][1]}
      </span>
      <span className="min-w-0">
        <small>
          {nodeLabel(node)} {position}
          {count && count > 1 && ' / ' + count + ' ↕'}
        </small>{' '}
        <span className="sg-node-name">{node.name}</span>
      </span>
    </>
  );
}

export function ConnectionGraph({ graph, onFocus, path, controls }: Props) {
  const [list, setList] = useState(false);
  const [highlight, setHighlight] = useState('');
  const { focus, edges } = graph;
  const otherTerms = graph.semantics?.filter((term) => !edges.some((edge) => edge.node.id === term.id));
  const groups = [edges.slice(0, Math.ceil(edges.length / 2)), edges.slice(Math.ceil(edges.length / 2))];
  const rows = Math.max(1, groups[0].length);
  const active = (edge: Graph['edges'][number]) =>
    edge.node.id === highlight || edge.music?.some((n) => n.id === highlight);

  function nodeButton(node: NodeRef, position?: number, relation?: string, count?: number) {
    return (
      <button
        type="button"
        key={node.id + '-' + position}
        className="sg-node"
        data-kind={node.kind}
        title={[relation, node.name, node.context].filter(Boolean).join(' · ')}
        onMouseEnter={() => setHighlight(node.id)}
        onMouseLeave={() => setHighlight('')}
        onFocus={() => setHighlight(node.id)}
        onBlur={() => setHighlight('')}
        onClick={() => {
          setHighlight('');
          onFocus(node);
        }}
      >
        <NodeName node={node} position={position} count={count} />
      </button>
    );
  }

  return (
    <div className="sg-network">
      <div className="flex flex-wrap justify-between gap-2 items-center mb-3">
        <div className="min-w-0">
          <small>
            {path
              ? edges.length
                ? 'Shortest path · ' + edges.length + (edges.length === 1 ? ' link' : ' links')
                : 'Path from'
              : nodeLabel(focus)}
          </small>
          <h2 className="font-display text-2xl" aria-live="polite">
            {focus.name}
            {path && edges.length > 0 && ' → ' + edges[edges.length - 1].node.name}
          </h2>
          {!path && focus.kind !== 'keyword' && focus.kind !== 'cycle' && focus.context && (
            <p className="text-ink-500">{focus.context}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {controls}
          {!path && (
            <div role="group" aria-label="Connection view" className="flex gap-1">
              <button aria-pressed={!list} onClick={() => setList(false)}>
                Graph
              </button>
              <button aria-pressed={list} onClick={() => setList(true)}>
                List
              </button>
            </div>
          )}
        </div>
      </div>
      {!edges.length && (
        <p>
          {graph.limited
            ? 'Path search limit reached. Try closer entries.'
            : path
              ? 'No path found in the published catalogue. Exit path to choose another destination.'
              : 'No connections found.'}
        </p>
      )}
      {edges.length > 0 && !list && !path && (
        <div className="sg-map" style={{ minHeight: Math.max(365, rows * 104) + 'px' }}>
          <svg className="sg-lines" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
            {groups.map((side, i) =>
              side.map((edge, j) => {
                const y = ((j + 0.5) * 500) / side.length;
                return (
                  <path
                    key={edge.node.id + '-' + j}
                    d={`M500 250 C${i ? 567 : 433} 250 ${i ? 570 : 430} ${y} ${i ? 665 : 335} ${y}`}
                    data-active={!!active(edge)}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              }),
            )}
          </svg>
          <div className="sg-centre" data-kind={focus.kind}>
            <div className="sg-seal">
              <NodeName node={focus} />
            </div>
          </div>
          {groups.map((side, i) => (
            <div key={i} className={'sg-wing ' + (i === 0 ? 'sg-left' : 'sg-right')}>
              {side.map((edge, j) => {
                const music = edge.music ?? [];
                const ragas = music.filter((n) => n.kind === 'raga');
                const tala = music.find((n) => n.kind === 'tala');
                return (
                  <div className="sg-branch" key={edge.node.id + '-' + j} data-active={!!active(edge)}>
                    {nodeButton(edge.node, edge.position, edge.relation)}
                    {!!music.length && (
                      <div className="sg-leaves">
                        {!!ragas.length && (
                          <div
                            className="sg-ragas"
                            data-multi={ragas.length > 1}
                            title={ragas.length > 1 ? 'Scroll for the ordered rāga sequence' : undefined}
                          >
                            {ragas.map((r, index) =>
                              nodeButton(
                                r,
                                ragas.length > 1 ? index + 1 : undefined,
                                undefined,
                                ragas.length,
                              ),
                            )}
                          </div>
                        )}
                        {tala && nodeButton(tala)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {path && edges.length > 0 && (
        <>
          <ol aria-label="Shortest path" className="sg-route">
            <li>{nodeButton(focus)}</li>
            {edges.map(({ node, relation, position }) => (
              <li key={node.id}>
                <span className="sg-relation">{relation}</span>
                {nodeButton(node, node.kind === 'raga' ? position : undefined, relation)}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-ink-500">Select any step to explore its connections.</p>
        </>
      )}
      {list && !path && (
        <ol className="sg-list">
          {edges.map(({ node, relation, position, music }, i) => (
            <li className="sg-step" key={i}>
              <span className="text-ink-500">
                {relation} {position}
              </span>
              {nodeButton(node, position, relation)}
              {node.kind !== 'keyword' && node.kind !== 'cycle' && node.context && (
                <span>{node.context}</span>
              )}
              {music?.filter((n) => n.kind === 'raga').map((n, j) => nodeButton(n, j + 1))}
              {music?.filter((n) => n.kind === 'tala').map((n) => nodeButton(n))}
            </li>
          ))}
        </ol>
      )}
      {!!otherTerms?.length && (
        <section className="mt-4">
          <h3 className="font-display text-lg mb-2">More connections for {focus.name}</h3>
          <div className="flex flex-wrap gap-2">{otherTerms.map((term) => nodeButton(term))}</div>
        </section>
      )}
    </div>
  );
}
