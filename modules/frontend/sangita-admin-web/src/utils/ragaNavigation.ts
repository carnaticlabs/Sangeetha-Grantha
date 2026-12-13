import type { Scheme } from '../data/melaComparison';
import type { RagaSearchResult } from './ragaFamilies';

export const views = ['Wheel', 'Table', 'Unplaced', 'Needs review'] as const;
export interface ExplorerState {
    view: typeof views[number];
    position: number;
    scheme: Scheme;
    query: string;
    id?: string;
    pages: Record<number, number>;
    expanded: Record<number, boolean>;
    notice?: string;
    showEdited?: boolean;
}
export const initialExplorer: ExplorerState = {
    view: 'Wheel', position: 1, scheme: 'Sampūrṇa', query: '', pages: {}, expanded: {},
};

export function reveal(state: ExplorerState, hit: RagaSearchResult): ExplorerState {
    const base = { ...state, id: undefined, notice: undefined, showEdited: false };
    if (hit.kind === 'review' || hit.kind === 'unplaced') {
        return { ...base, view: hit.kind === 'review' ? 'Needs review' : 'Unplaced', id: hit.raga.id };
    }
    const position = hit.position;
    const page = hit.kind === 'janya' ? hit.page : 1;
    return {
        ...base, position,
        view: state.view === 'Table' && 'raga' in hit ? 'Table' : 'Wheel',
        scheme: hit.kind === 'comparison' ? hit.scheme : state.scheme,
        id: hit.kind === 'janya' ? hit.raga.id : undefined,
        pages: { ...state.pages, [position]: Math.max(page, state.pages[position] ?? 1) },
        expanded: { ...state.expanded, [position]: true },
    };
}
