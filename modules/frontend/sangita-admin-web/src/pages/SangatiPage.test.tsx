import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '../test/test-utils';
import { decide } from '../api/sangati';
import { buildKrithiPayload } from '../utils/krithi-mapper';
import type { Deity } from '../types';
import { ConnectionGraph } from '../components/sangati/ConnectionGraph';
import SangatiPage from './SangatiPage';

vi.mock('../hooks/useReferenceData', () => ({
  useReferenceData: () => ({ composers: [], ragas: [], temples: [] }),
}));
vi.mock('../api/sangati', () => {
  const work = {
    id: 'work',
    title: 'Test work',
    form: 'KRITHI',
    composer: { id: 'c', name: 'Composer' },
    ragas: [],
    status: 'MISSING',
    clues: ['Siva'],
  };
  return {
    decide: vi.fn().mockRejectedValue(new Error('API Error 409')),
    readSangati: async (url: string) =>
      url.startsWith('/queue')
        ? { items: [work], total: 1, counts: { ALL: 1, OPEN: 1 } }
        : { work, version: 'v', history: [], evidence: [], deities: [{ id: 'd', name: 'Deity' }] },
  };
});

describe('Sangati', () => {
  it('keeps off-page keywords navigable and identifies reviewed memberships', async () => {
    const onFocus = vi.fn();
    const cycle = { id: 'c', kind: 'cycle', name: 'Pancha Bhuta' } as const;
    const term = { id: 'a', kind: 'keyword', context: 'Element', name: 'Appu' } as const;
    const { user } = render(
      <ConnectionGraph
        path={false}
        controls={null}
        onFocus={onFocus}
        graph={{
          focus: { id: 'w', kind: 'work', name: 'jambU patE' },
          total: 2,
          edges: [{ node: cycle, relation: 'Reviewed collection' }],
          semantics: [cycle, term],
        }}
      />,
    );
    expect(screen.getAllByText('Reviewed collection').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /Indexed · Element Appu/ }));
    expect(onFocus).toHaveBeenCalledWith(term);
  });

  it('requires confirmation and keeps a draft after a stale save', async () => {
    const { user } = render(<SangatiPage />);
    await user.selectOptions(await screen.findByLabelText('Decision'), 'DEFER');
    await user.type(screen.getByLabelText('Reason'), 'Check another source');
    await user.click(screen.getByText('Preview decision'));
    expect(decide).not.toHaveBeenCalled();
    await user.click(screen.getByText('Confirm decision'));
    await user.click(await screen.findByText('Reload record'));
    expect(screen.getByLabelText('Reason')).toHaveValue('Check another source');
    expect(decide).toHaveBeenCalledWith('work', expect.objectContaining({ version: 'v', action: 'DEFER' }));
  });

  it('does not resubmit a published deity when saving other metadata', () => {
    const deity = { id: 'd' } as Deity;
    expect(buildKrithiPayload({ status: 'PUBLISHED', deity })).not.toHaveProperty('deityId');
    expect(buildKrithiPayload({ status: 'DRAFT', deity })).toHaveProperty('deityId', 'd');
  });
});

describe('Sangati graph', () => {
  it('shows a work with independently navigable rāga and tāla nodes', async () => {
    const { ConnectionGraph } = await import('../components/sangati/ConnectionGraph');
    const onFocus = vi.fn();
    const tala = { id: 't', kind: 'tala' as const, name: 'Ādi' };
    const { user, container } = render(
      <ConnectionGraph
        graph={{
          focus: { id: 'c', name: 'Composer', kind: 'composer' },
          total: 1,
          edges: [
            {
              node: { id: 'w', name: 'Title', kind: 'work', form: 'SWARAJATHI' },
              relation: 'Composed',
              music: [tala, { id: 'r', kind: 'raga', name: 'Rāga A' }],
            },
          ],
        }}
        onFocus={onFocus}
        path={false}
        controls={null}
      />,
    );
    const branch = container.querySelector('.sg-branch')!;
    expect(branch).toHaveTextContent('Swarajathi');
    expect(branch).toHaveTextContent('Rāga A');
    await user.click(branch.querySelector('button[data-kind=tala]')!);
    expect(onFocus).toHaveBeenCalledWith(tala);
  });
});
