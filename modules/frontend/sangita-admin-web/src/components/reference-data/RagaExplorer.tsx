import type { Raga } from '../../types';
import { views, reveal, type ExplorerState } from '../../utils/ragaNavigation';
import { readings } from '../../data/melaComparison';
import { searchRagas, type RagaFamilies, type RagaSearchResult } from '../../utils/ragaFamilies';
import { RagaTreeGrid } from './RagaTreeGrid';
import { RagaWheel } from './RagaWheel';
import { CatalogueRow, RagaFamilyPanel } from './RagaFamilyPanel';
import './raga-wheel.css';


export interface ExplorerProps {
    families: RagaFamilies;
    state: ExplorerState;
    update: (patch: Partial<ExplorerState>) => void;
    onCreate: () => void;
    onBack: () => void;
    onEdit: (row: Raga) => void;
    onDelete: (row: Raga) => void;
}

function describe(hit: RagaSearchResult) {
    switch (hit.kind) {
        case 'position': return `Position ${hit.position}`;
        case 'comparison': return `${hit.name} · ${hit.scheme} reference · ${hit.position}`;
        case 'parent': return `${hit.raga.name} · Catalogue parent · ${hit.position}`;
        case 'janya': return `${hit.raga.name} · Catalogue janya of ${hit.parent.name} · ${hit.position}`;
        case 'review': return `${hit.raga.name} · Needs review`;
        case 'unplaced': return `${hit.raga.name} · Unplaced`;
    }
}

export function RagaExplorer(props: ExplorerProps) {
    const { state, update, families, onBack, onCreate } = props;
    const { counts, byId } = families;
    const { query, view, position, scheme } = state;
    const hits = searchRagas(families, query, readings);
    const matches = query.trim() ? new Set(hits.flatMap(hit => 'raga' in hit ? [hit.raga.id] : [])) : undefined;
    const list = view === 'Unplaced' ? families.unplaced.map(raga => ({ raga, reasons: [] })) : families.review;
    const visible = list.filter(({ raga }) => !matches || matches.has(raga.id) ||
        (raga.id === state.id && state.showEdited));
    return <div className="rw space-y-4">
        <div className="rw-flex justify-between">
            <div>
                <button className="rw-link" onClick={onBack}>‹ Reference Data</button>
                <h1 className="font-display text-3xl">Ragas</h1>
                <p>Catalogue · {counts.parents} mēḷakartas · {counts.janyas} direct janyas · {counts.unplaced} unplaced
                    {counts.review > 0 && ` · ${counts.review} need review`}</p>
            </div>
            <button className="rw-create" onClick={onCreate}>Create New</button>
        </div>
        <div className="rw-flex">
            {views.map(v => <button key={v} aria-pressed={view === v} onClick={() => update({
                view: v, expanded: v === 'Table' ? { ...state.expanded, [position]: true } : state.expanded,
            })}>{v}</button>)}
        </div>
        <form className="rw-flex" onSubmit={e => {
            e.preventDefault();
            if (hits.length === 1) update(reveal(state, hits[0]));
        }}>
            <input type="search" className="flex-1" aria-label="Search ragas" placeholder="Search by name or position"
                value={query} onChange={e => update({ query: e.target.value, showEdited: false })} />
            {query && <button type="button" onClick={() => update({ query: '' })}>Clear search</button>}
        </form>
        {state.notice && <p role="status">{state.notice}</p>}
        {!byId.size ? <p>No ragas in the catalogue.</p> : <>
            {matches && <>
                <p role="status">{hits.length ? `${hits.length} search results including references · Current selection retained` : 'No search matches'}</p>
                <div className="rw-results">
                    {hits.map(hit => <button key={'raga' in hit ? hit.raga.id : describe(hit)}
                        onClick={() => update(reveal(state, hit))}>{describe(hit)}</button>)}
                </div>
            </>}
            {view === 'Wheel' ? <div className="rw-layout">
                <RagaWheel position={position} scheme={scheme} changeScheme={value => update({ scheme: value })}
                    select={value => update(reveal(state, { kind: 'position', position: value }))} />
                <RagaFamilyPanel explorer={props} />
            </div> : view === 'Table' ? <RagaTreeGrid explorer={props} matches={matches} /> :
                <section className="rw-card">
                    <h2 className="font-display text-xl">{view} · {visible.length} of {list.length}</h2>
                    {view === 'Unplaced' && <p>No number or parent recorded. Membership in either tradition is unknown.</p>}
                    {!visible.length && <p>No records to show.</p>}
                    {visible.map(({ raga, reasons }) =>
                        <CatalogueRow key={raga.id} row={raga} reason={reasons.join(' · ')} explorer={props} />)}
                </section>}
        </>}
    </div>;
}
