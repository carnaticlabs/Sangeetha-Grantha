import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, fail = false) {
    const traffic = { reads: 0, writes: 0 };
    const parents = Array.from({ length: 72 }, (_, i) => ({
        id: String(i + 1), name: i ? `Parent ${i + 1}` : 'Kanakāngi', melakartaNumber: i + 1,
    }));
    let children = Array.from({ length: 21 }, (_, i) => ({
        id: 'c' + i, name: i === 20 ? 'Zebra' : `Child ${i}`, nameNormalized: 'alias' + i,
        parentRagaId: '1', arohanam: 'S R R G', avarohanam: 'ஸ ந த',
    }));
    await page.route('**/v1/**', route => {
        const req = route.request();
        const path = new URL(req.url()).pathname;
        if (req.method() !== 'GET') {
            traffic.writes++;
            expect(path).toBe('/v1/admin/ragas/c20');
            if (req.method() === 'DELETE') {
                children = children.filter(c => c.id !== 'c20');
                return route.fulfill({ status: 204 });
            }
            expect(req.method()).toBe('PUT');
            const saved = { id: 'c20', ...req.postDataJSON() };
            children[20] = saved;
            return route.fulfill({ json: saved });
        }
        if (path === '/v1/ragas') {
            traffic.reads++;
            if (fail && traffic.reads <= 2) return route.fulfill({ status: 503 });
            return route.fulfill({ json: [...parents, ...children, { id: 'u', name: 'Solo' }] });
        }
        return route.fulfill({ json: path.endsWith('/talas') ? [{ id: 't', name: 'Adi' }] : {} });
    });
    await page.goto('/reference');
    await page.getByText('Ragas', { exact: true }).click();
    return traffic;
}

test('retry, pointer and keyboard positions, reference and read-only navigation', async ({ page }) => {
    const traffic = await open(page, true);
    await page.getByRole('button', { name: 'Retry' }).click();
    const selector = page.getByLabel('Family position');
    await expect(selector).toHaveValue('1');
    for (const n of [6, 7, 36, 37, 72, 1]) {
        const spoke = page.locator(`[data-position="${n}"]`);
        await spoke.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        const point = await spoke.evaluate(el => {
            const p = new DOMPoint(0, -300).matrixTransform((el as SVGGElement).getScreenCTM()!);
            return { x: p.x, y: p.y };
        });
        await page.mouse.click(point.x, point.y);
        await expect(selector).toHaveValue(String(n));
    }
    await selector.press('2');
    await expect(selector).toHaveValue('2');
    await selector.selectOption('1');
    await page.getByRole('button', { name: 'Asampūrṇa' }).click();
    await expect(page.getByRole('heading', { name: 'Kanakāmbari' })).toBeVisible();
    await expect(page.getByText('Catalogue janyas of Kanakāngi (21)')).toBeVisible();
    await expect(page.getByRole('link', { name: /Pradarśinī/ })).toHaveAttribute('href', /guruguha/);
    await page.getByRole('button', { name: 'Unplaced' }).click();
    await expect(page.getByText('Solo')).toBeVisible();
    await page.getByRole('button', { name: /Reference Data/ }).click();
    await page.getByText('Talas', { exact: true }).click();
    await expect(page.getByText('Adi', { exact: true })).toBeVisible();
    expect(traffic).toEqual({ reads: 3, writes: 0 });
});

test('reveal child 21, cancel, reassign and delete through intercepted requests', async ({ page }) => {
    const traffic = await open(page);
    await page.getByLabel('Search ragas').fill('Zebra');
    await page.getByRole('button', { name: /Zebra · Catalogue/ }).click();
    await expect(page.getByText('Ārohaṇa · S R R G')).toBeVisible();
    const edit = page.getByRole('button', { name: 'Edit Zebra' });
    await edit.click();
    await expect(page.getByLabel('Normalized Name')).toHaveValue('alias20');
    await expect(page.getByLabel('Parent Raga')).toHaveValue('1');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toBeFocused();
    await edit.click();
    await page.getByLabel('Parent Raga').selectOption('7');
    await page.getByRole('button', { name: /Save Changes/ }).click();
    await expect(page.getByLabel('Family position')).toHaveValue('7');
    await page.getByRole('button', { name: 'Table' }).click();
    await expect(page.getByLabel('Search ragas')).toHaveValue('Zebra');
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', { name: 'Delete Zebra' }).click();
    await expect(page.getByText('Record deleted.')).toBeVisible();
    expect(traffic).toEqual({ reads: 3, writes: 2 });
});

test.describe('phone', () => {
    test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, colorScheme: 'dark' });
    test('compact wheel and touch selection', async ({ page }) => {
        const traffic = await open(page);
        await page.getByRole('button', { name: 'Asampūrṇa' }).tap();
        await page.getByLabel('Family position').selectOption('72');
        await expect(page.getByRole('heading', { name: 'Rasamañjari' })).toBeVisible();
        await expect(page.locator('.rw-full').first()).toBeHidden();
        await expect(page.locator('.rw-compact').first()).toBeVisible();
        await page.getByRole('button', { name: 'Table' }).tap();
        expect(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        expect(traffic).toEqual({ reads: 1, writes: 0 });
    });
});
