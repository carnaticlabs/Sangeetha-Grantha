import { test, expect } from '@playwright/test';

// Isolate all Sangati writes from the developer catalogue.
test('explore a work, verify a citation and reverse the decision', async ({ page }) => {
  const composer = { id: 'c', name: 'Composer', kind: 'composer' };
  const work = { id: 'w', title: 'Test work', form: 'KRITHI', composer, ragas: [], clues: ['rAma'] };
  const deity = { id: 'd', name: 'Rama', kind: 'deity' };
  const evidence = [{ anchor: 'lyric:l', content: 'rAma', label: 'PALLAVI · latin · 1', fingerprint: '1' }];
  const history: {
    id: string;
    action: string;
    after?: string;
    reason: string;
    actor: string;
    date: string;
  }[] = [];
  await page.context().route('**/v1/admin/sangati/**', async (route) => {
    const url = new URL(route.request().url());
    const verified = history.length === 1;
    const current = { ...work, status: verified ? 'VERIFIED' : 'MISSING', deity: verified ? deity : null };
    if (route.request().method() === 'POST') {
      const command = route.request().postDataJSON();
      if (command.version !== String(history.length))
        return route.fulfill({ status: 409, json: { message: 'Version conflict' } });
      if (!verified)
        expect(command).toMatchObject({ action: 'ADD', target: 'd', anchor: 'lyric:l', excerpt: 'rAma' });
      else expect(command).toMatchObject({ action: 'REVERSE', reverses: '1' });
      history.unshift({
        id: String(history.length + 1),
        action: command.action,
        after: verified ? undefined : 'd',
        reason: command.reason,
        actor: 'Reviewer',
        date: new Date().toISOString(),
      });
      return route.fulfill({ json: { id: history[0].id } });
    }
    if (url.pathname.endsWith('/queue'))
      return route.fulfill({ json: { items: [current], total: 1, counts: { ALL: 1 } } });
    if (url.pathname.includes('neighbourhood'))
      return route.fulfill({
        json: {
          focus: { id: 'w', name: work.title, kind: 'work' },
          edges: [{ node: composer, relation: 'Composer' }],
          total: 1,
        },
      });
    return route.fulfill({
      json: { work: current, version: String(history.length), history, evidence, deities: [deity] },
    });
  });
  await page.goto('/sangati?view=graph&focus=w');
  await page.getByText('Review work', { exact: true }).click();
  const other = await page.context().newPage();
  await other.goto('/sangati?work=w');
  await other.getByLabel('Decision', { exact: true }).selectOption('DEFER');
  await other.getByLabel('Reason').fill('Draft from another tab');
  await other.getByText('Preview decision').click();
  await page.getByText('Cite passage').click();
  await page.getByLabel('Catalogue deity').selectOption('d');
  await page.getByLabel('Section and line or page').fill('Line one');
  await page.getByLabel('Exact excerpt').fill('rAma');
  await page.getByLabel('Reason').fill('Confirmed against test passage');
  await page.getByText('Preview decision').click();
  await page.getByText('Confirm decision').click();
  await expect(page.getByText(/Decision saved/)).toBeVisible();
  await other.getByText('Confirm decision').click();
  await other.getByText('Reload record').click();
  await expect(other.getByText(/Current deity/)).toContainText('Rama');
  await expect(other.getByLabel('Reason')).toHaveValue('Draft from another tab');
  await other.close();
  await page.reload();
  await page.getByLabel('Decision', { exact: true }).selectOption('REVERSE');
  await page.getByLabel('Reason').fill('Reverse test decision');
  await page.getByText('Preview decision').click();
  await page.getByText('Confirm decision').click();
  await expect(page.getByText(/Decision saved/)).toBeVisible();
  expect(history.map((e) => e.action)).toEqual(['REVERSE', 'ADD']);
});

test('Propose keeps the curator draft and switches between passage and source citations', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1339, height: 864 });
  const work = {
    id: 'w',
    title: 'Test work',
    form: 'KRITHI',
    composer: { id: 'c', kind: 'composer', name: 'Composer' },
    ragas: [],
    clues: [],
    status: 'MISSING',
  };
  const evidence = [
    { anchor: 'lyric:l', label: 'PALLAVI · latin · 1', content: 'rAma', fingerprint: '1' },
    { anchor: 'source:s', label: 'HTML', url: 'https://example.org/work', fingerprint: '2' },
  ];
  const submissions: unknown[] = [];
  await page.route('**/v1/admin/sangati/**', async (route) => {
    if (route.request().method() === 'POST') {
      submissions.push(route.request().postDataJSON());
      return route.fulfill({ json: { id: 'saved' } });
    }
    if (route.request().url().includes('/queue'))
      return route.fulfill({ json: { items: [work], total: 1, counts: { ALL: 1 } } });
    return route.fulfill({
      json: { work, evidence, history: [], deities: [{ id: 'd', name: 'Rama' }], version: '1' },
    });
  });
  await page.goto('/sangati?work=w');
  const review = page.locator('#sg-decision');
  await page.getByLabel('Decision', { exact: true }).selectOption('PROPOSE');
  await page.getByLabel('Catalogue deity').selectOption('d');
  await page.getByLabel('Reason').fill('Check the reading');
  await page.getByText('Cite passage').click();
  await expect(review.getByLabel('Exact excerpt')).toHaveValue('rAma');
  await expect(review.getByLabel('Section and line or page')).toHaveValue('PALLAVI · latin · 1');
  await page.getByText('Preview decision').click();
  await expect(review).toContainText('Supporting evidence');
  await page.getByText('Cite source').click();
  await expect(review).toContainText('https://example.org/work');
  await expect(review.getByLabel('Exact excerpt')).toHaveValue('');
  await expect(review.getByLabel('Catalogue deity')).toHaveValue('d');
  await expect(review.getByLabel('Reason')).toHaveValue('Check the reading');
  await review.getByLabel('Section and line or page').fill('Page 2');
  await review.getByLabel('Exact excerpt').fill('Source quotation');
  await page.getByText('Preview decision').click();
  await expect(review).toContainText('The published deity stays unchanged');
  expect(submissions).toHaveLength(0);
  await page.getByText('Confirm decision').click();
  await expect(page.getByText(/Decision saved/)).toBeVisible();
  expect(submissions).toEqual([
    expect.objectContaining({
      action: 'PROPOSE',
      target: 'd',
      anchor: 'source:s',
      locator: 'Page 2',
      excerpt: 'Source quotation',
    }),
  ]);
});

test('a tag opens its repertoire and a responsive graph with an explicit list option', async ({ page }) => {
  await page.setViewportSize({ width: 1177, height: 864 });
  const tag = { id: 't', displayNameEn: 'Abhayamba Vibhakti Krithis', slug: 'abhayamba', category: 'OTHER' };
  const edge = {
    node: { id: 'w', name: 'abhayAmbA jagadambA', kind: 'work', form: 'KRITHI' },
    relation: 'Reviewed collection',
    music: [
      { kind: 'raga', name: 'Mechakalyāni', id: 'r' },
      { kind: 'tala', name: 'Adi', id: 'a' },
    ],
  };
  await page.route('**/v1/admin/tags', (route) => route.fulfill({ json: [tag] }));
  await page.route('**/v1/admin/sangati/neighbourhood/t?*', (route) =>
    route.fulfill({
      json: {
        focus: { id: 't', kind: 'cycle', name: tag.displayNameEn },
        total: 1,
        edges: [edge],
      },
    }),
  );
  await page.goto('/tags');
  const trigger = page.getByRole('button', { name: tag.displayNameEn });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: tag.displayNameEn });
  await expect(dialog.locator('tbody td')).toHaveText([edge.node.name, 'Mechakalyāni', 'Adi']);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await trigger.click();
  await dialog.getByRole('link', { name: /Explore in Sangati/ }).click();
  await expect(page.locator('.sg-map')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Navagraha' })).toHaveCount(0);
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.locator('.sg-list')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Graph', exact: true }).click();
  await expect(page.locator('.sg-map')).toBeVisible();
});

test('trace keeps the origin, searches for a different destination and exits to the graph', async ({
  page,
}) => {
  const focus = { id: 'r', kind: 'raga', name: 'Bālahamsa' };
  const work = { id: 'w', kind: 'work', name: 'daNDamu' };
  const composer = { id: 'c', kind: 'composer', name: 'Tyagaraja' };
  const first = { node: work, relation: 'Set in rāga', position: 1 };
  await page.route('**/v1/admin/sangati/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/queue')) return route.fulfill({ json: { items: [], total: 0, counts: {} } });
    if (url.pathname.endsWith('/search')) return route.fulfill({ json: [focus, composer] });
    if (url.pathname.endsWith('/path')) {
      expect(url.searchParams.get('from')).toBe('r');
      const edges =
        url.searchParams.get('to') === 'c' ? [first, { node: composer, relation: 'Composer' }] : [first];
      return route.fulfill({ json: { focus, edges, total: edges.length } });
    }
    return route.fulfill({ json: { focus, edges: [first], total: 1 } });
  });
  await page.goto('/sangati?view=graph&focus=r');
  const trace = page.getByRole('button', { name: 'Trace a path' });
  await trace.click();
  const search = page.getByRole('searchbox');
  await expect(search).toBeFocused();
  await expect(page.getByText(/Starting from Bālahamsa/)).toBeVisible();
  await search.press('Escape');
  await trace.click();
  await search.fill('Tyagaraja');
  await expect(page.locator('.sg-work')).toHaveCount(1);
  await search.press('Enter');
  const steps = page.getByRole('list', { name: 'Shortest path' }).getByRole('listitem');
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(1)).toContainText('daNDamu');
  await expect(steps.last()).toContainText('Tyagaraja');
  await page.getByRole('button', { name: 'Exit path' }).click();
  await trace.click();
  await page.locator('.sg-map button').first().click();
  await expect(steps).toHaveCount(2);
});
