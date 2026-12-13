import { useEffect, useRef } from 'react';
import type { Raga } from '../../types';
import { chakra, comparison, label, madhyama, schemes } from '../../data/melaComparison';
import { JANYAS_PER_PAGE, type FamilySlot } from '../../utils/ragaFamilies';
import type { ExplorerProps } from './RagaExplorer';

export function Scales({ row }: { row: Raga }) {
    return <div className="rw-scales">
        <div>Ārohaṇa · {row.arohanam?.trim() ? row.arohanam : 'Not recorded'}</div>
        <div>Avarohaṇa · {row.avarohanam?.trim() ? row.avarohanam : 'Not recorded'}</div>
    </div>;
}

export function Actions({ row, explorer, parent }: { row: Raga; explorer: ExplorerProps; parent?: boolean }) {
    return <div className="rw-flex">
        <button className="rw-link" data-edit-id={row.id} aria-label={`Edit ${row.name}`} onClick={() => explorer.onEdit(row)}>Edit</button>
        {!parent && row.melakartaNumber == null && <button className="rw-link" aria-label={`Delete ${row.name}`}
            onClick={() => { if (confirm(`Delete "${row.name}"?`)) explorer.onDelete(row); }}>Delete</button>}
    </div>;
}

export function CatalogueRow({ row, explorer, reason, expandable }: {
    row: Raga; explorer: ExplorerProps; reason?: string; expandable?: boolean;
}) {
    const { state, update } = explorer;
    const selected = state.id === row.id;
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (selected) ref.current?.scrollIntoView?.({ block: 'nearest' });
    }, [selected, state.view]);
    return <div className="rw-row" ref={ref} data-selected={selected}>
        {expandable ? <button aria-expanded={selected} onClick={() => update({ id: selected ? undefined : row.id })}>
            {row.name} {selected ? '−' : '+'}
        </button> : <strong>{row.name}</strong>}
        {reason && <p>{reason}</p>}
        {(!expandable || selected) && <><Scales row={row} /><Actions row={row} explorer={explorer} /></>}
    </div>;
}

export function Children({ slot, explorer, table = false }: {
    slot: FamilySlot; explorer: ExplorerProps; table?: boolean;
}) {
    const { state, update } = explorer;
    const page = state.pages[slot.position] ?? 1;
    const shown = page * JANYAS_PER_PAGE;
    return <>
        {!slot.children.length && <p>No direct janyas recorded.</p>}
        {slot.children.slice(0, shown).map(row =>
            <CatalogueRow key={row.id} row={row} explorer={explorer} expandable={!table} />)}
        {shown < slot.children.length && <button onClick={() => update({
            pages: { ...state.pages, [slot.position]: page + 1 },
        })}>Show {Math.min(JANYAS_PER_PAGE, slot.children.length - shown)} more ({shown} of {slot.children.length})</button>}
    </>;
}

export function RagaFamilyPanel({ explorer }: { explorer: ExplorerProps }) {
    const { state: { position, scheme }, families } = explorer;
    const slot = families.slots[position - 1];
    const { parent, children, conflicts } = slot;
    return <section className="rw-card space-y-3" aria-label="Selected family">
        <div role="status">
            <p className="text-sm text-ink-600">{position} · {chakra(position)} · {madhyama(position)}</p>
            <h2 className="font-display text-2xl">{label(scheme, position)}</h2>
            <span className="sr-only">{scheme}. {parent ? `${children.length} catalogue janyas of ${parent.name}` : 'Family unavailable'}</span>
        </div>
        <div className="bg-cream rounded-lg p-3 space-y-2">
            {schemes.map(s => {
                const source = comparison[s].get(position);
                return <div key={s}>
                    <p>{s} · <strong>{label(s, position)}</strong></p>
                    {source && <a className="text-xs text-ink-600" href={source.url} target="_blank" rel="noreferrer">
                        {source.title} · {source.locator} ({source.status})
                    </a>}
                </div>;
            })}
            <p className="text-xs">Names share a position only. Scales and parentage follow the catalogue.</p>
        </div>
        {parent ? <>
            <h3 className="font-semibold">Catalogue scales of {parent.name}</h3>
            <Scales row={parent} /><Actions row={parent} explorer={explorer} parent />
            <h3 className="font-semibold">Catalogue janyas of {parent.name} ({children.length})</h3>
            <Children slot={slot} explorer={explorer} />
        </> : <>
            <p>{conflicts.length ? 'Conflicting assignments. Family unavailable.' : 'No catalogue parent at this position.'}</p>
            {conflicts.map(({ raga, reasons }) =>
                <CatalogueRow key={raga.id} row={raga} reason={reasons.join(' · ')} explorer={explorer} />)}
        </>}
    </section>;
}
