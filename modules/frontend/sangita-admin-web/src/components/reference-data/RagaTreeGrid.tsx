import { useEffect, useRef } from 'react';
import type { ExplorerProps } from './RagaExplorer';
import { Actions, Children, Scales } from './RagaFamilyPanel';

export function RagaTreeGrid({ explorer, matches }: { explorer: ExplorerProps; matches?: Set<string> }) {
    const { families, state, update } = explorer;
    const selected = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!state.id || families.byId.get(state.id)?.kind !== 'janya') selected.current?.scrollIntoView?.({ block: 'nearest' });
    }, [state.position, state.id, families]);
    return <section className="rw-card rw-table" aria-label="Catalogue families">
        {!families.slots[state.position - 1].parent && <p>Position {state.position} has no valid catalogue parent.</p>}
        {families.slots.map(slot => {
            const { position, parent, children } = slot;
            if (!parent) return null;
            const current = position === state.position;
            const filtered = matches && !matches.has(parent.id) && !current
                ? children.filter(row => matches.has(row.id)) : children;
            if (matches && !current && !matches.has(parent.id) && !filtered.length) return null;
            const open = state.expanded[position] ?? (current || !!matches);
            return <div className="rw-row" data-selected={current} key={parent.id} ref={current ? selected : undefined}>
                <div className="rw-parent">
                    <button aria-expanded={open} onClick={() => update({
                        position, id: undefined, expanded: { ...state.expanded, [position]: !open },
                    })}>{open ? '−' : '+'} {position} · {parent.name} ({children.length})</button>
                    <Scales row={parent} />
                    <Actions row={parent} parent explorer={explorer} />
                </div>
                {open && <div className="rw-children">
                    <Children slot={{ ...slot, children: filtered }} explorer={explorer} table />
                </div>}
            </div>;
        })}
    </section>;
}
