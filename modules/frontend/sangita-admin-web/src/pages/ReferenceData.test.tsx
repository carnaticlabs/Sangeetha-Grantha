import { expect, it, vi } from 'vitest';
import { render, screen } from '../test/test-utils';
import { createRaga, getRagas, updateRaga } from '../api/client';
import ReferenceData from './ReferenceData';

vi.mock('../api/client', () => ({
    createRaga: vi.fn(), getRagas: vi.fn(), getReferenceStats: async () => ({}), updateRaga: vi.fn(),
}));

const parent = { id: 'one', name: 'Kanakāngi', nameNormalized: 'kanakangi', melakartaNumber: 1, createdAt: '', updatedAt: '' };

it('separates the empty catalogue from failed fetch and retry', async () => {
    vi.mocked(getRagas).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    await user.click(await screen.findByText('Retry'));
    expect(await screen.findByText('No ragas in the catalogue.')).toBeVisible();
});

it('shows all duplicate claimants and keeps unresolved targets available in the editor', async () => {
    vi.mocked(getRagas).mockResolvedValueOnce([parent, { ...parent, id: 'two', name: 'Duplicate' },
        { ...parent, id: 'three', name: 'Broken', melakartaNumber: undefined, parentRagaId: 'missing' }]);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    expect(await screen.findByText(/Family unavailable\./, { selector: 'p' })).toBeVisible();
    expect(screen.getAllByText('Duplicate mēḷakarta number')).toHaveLength(2);
    await user.click(screen.getByText('Needs review'));
    await user.click(screen.getByLabelText('Edit Broken'));
    expect(screen.getByLabelText('Parent Raga')).toHaveValue('missing');
    await user.type(screen.getByLabelText('Melakarta Number'), '2');
    expect(screen.getByRole('alert')).toHaveTextContent('never both');
    expect(screen.getByRole('button', { name: /Save Changes/ })).toBeDisabled();
});

it('retains the draft after a failed save and follows the refreshed ID after a failed read', async () => {
    const saved = { ...parent, name: 'Renamed', melakartaNumber: 2 };
    vi.mocked(getRagas).mockResolvedValueOnce([parent]).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([saved]);
    vi.mocked(updateRaga).mockRejectedValueOnce(new Error('conflict')).mockResolvedValueOnce(saved);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    await user.click(await screen.findByLabelText('Edit Kanakāngi'));
    const number = screen.getByLabelText('Melakarta Number');
    await user.clear(number);
    expect(screen.getByRole('alert')).toHaveTextContent('cannot clear');
    await user.type(number, '2');
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Save failed');
    expect(number).toHaveValue('2');
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    await user.click(await screen.findByText('Retry'));
    expect(await screen.findByLabelText('Family position')).toHaveValue('2');
    expect(screen.getByText('Catalogue scales of Renamed')).toBeVisible();
});

it('waits for the mutation refresh and explains a missing ID without showing stale scales', async () => {
    let resolveRefresh!: (rows: typeof parent[]) => void;
    const refresh = new Promise<typeof parent[]>(resolve => { resolveRefresh = resolve; });
    vi.mocked(getRagas).mockResolvedValueOnce([parent]).mockReturnValueOnce(refresh);
    vi.mocked(updateRaga).mockResolvedValueOnce(parent);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    await user.click(await screen.findByLabelText('Edit Kanakāngi'));
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    expect(screen.getByRole('button', { name: /Save Changes/ })).toBeDisabled();
    resolveRefresh([]);
    expect(await screen.findByText('Record unavailable after refresh.')).toBeVisible();
    expect(screen.queryByText('Catalogue scales of Kanakāngi')).toBeNull();
});

it('searches a provisional name by position and keeps the catalogue parent on scheme changes', async () => {
    vi.mocked(getRagas).mockResolvedValueOnce([parent]);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    await user.type(await screen.findByLabelText('Search ragas'), 'Kanakambari');
    await user.click(screen.getByText('Kanakāmbari · Asampūrṇa reference · 1'));
    expect(screen.getByRole('heading', { name: 'Kanakāmbari' })).toBeVisible();
    expect(screen.getByText('Catalogue scales of Kanakāngi')).toBeVisible();
    await user.click(screen.getByText('Clear search'));
    await user.click(screen.getByText('Sampūrṇa'));
    expect(screen.getByLabelText('Family position')).toHaveValue('1');
    expect(screen.getByText('No direct janyas recorded.')).toBeVisible();
});

it('creates an unplaced record from an empty catalogue and reveals the returned ID', async () => {
    const created = { ...parent, name: 'New record', melakartaNumber: undefined };
    vi.mocked(getRagas).mockResolvedValueOnce([]).mockResolvedValueOnce([created]);
    vi.mocked(createRaga).mockResolvedValueOnce(created);
    const { user } = render(<ReferenceData />);
    await user.click(screen.getByText('Ragas'));
    await user.click(await screen.findByText('Create New'));
    await user.type(screen.getByLabelText(/^Name/), created.name);
    await user.click(screen.getByRole('button', { name: /Save Changes/ }));
    expect(await screen.findByText('Unplaced · 1 of 1')).toBeVisible();
    expect(screen.getByLabelText('Edit New record')).toBeVisible();
    expect(createRaga).toHaveBeenCalledWith(expect.objectContaining({
        name: created.name, parentRagaId: null, melakartaNumber: null,
    }));
});
