// Savutestit: sovellus käynnistyy, Esimerkkimetsän yhteenveto, kuviot ja
// Työkalut toimivat puhelimessa, tabletissa ja työpöydällä ilman JS-virheitä.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }, testInfo) => {
    // Ei esittelyä ensimmäisellä avauksella: se peittäisi kartan
    await page.addInitScript(() => localStorage.setItem('metsainfo.esittely', 'ohitettu'));
    const virheet = [];
    page.on('pageerror', e => virheet.push(e.message));
    page.on('console', m => { if (m.type() === 'error') virheet.push(m.text()); });
    testInfo.virheet = virheet;
});

test.afterEach(async ({}, testInfo) => {
    expect(testInfo.virheet, 'JS-virheet sivulla').toEqual([]);
});

test('Esimerkkimetsän yhteenveto aukeaa', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.summary-section.group-puusto').first()).toBeAttached();
    await expect(page.locator('body')).toContainText('Esimerkkimetsä');
    await expect(page.locator('.stand-header')).toHaveCount(12);
});

test('kuviolistan kuvio aukeaa', async ({ page, isMobile }, testInfo) => {
    await page.goto('./');
    await expect(page.locator('.stand-header').first()).toBeAttached();
    if (isMobile) {
        // Puhelimessa paneeli on alussa koottuna: kahvasta auki, sitten Kuviot-välilehti
        // (tabletissa paneeli on sivulla valmiiksi auki)
        if (testInfo.project.name === 'puhelin') await page.locator('#sheet-handle').click();
        await page.locator('button[data-tab="stands"]').click();
    }
    const ensimmainen = page.locator('.tab-panel[data-tab="stands"] .stand-header').first();
    // Keskelle: ylälaidassa pysyvä välilehtipalkki peittäisi reunaan vieritetyn otsikon
    await ensimmainen.evaluate(e => e.scrollIntoView({ block: 'center' }));
    await ensimmainen.click();
    await expect(page.locator('.tab-panel[data-tab="stands"] .stand-item').first()).toBeVisible();
});

test('Työkalut-lista avautuu', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.stand-header').first()).toBeAttached();
    await page.locator('[aria-label="Työkalut"]').first().click();
    await expect(page.locator('.tyokalut-lista .tk-item').first()).toBeVisible();
    expect(await page.locator('.tyokalut-lista .tk-item').count()).toBeGreaterThan(5);
});

test('päivitysilmoitus: näkyy, Myöhemmin piilottaa saman version', async ({ page }) => {
    await page.goto('./?paivitystesti=9.9.9');
    const kortti = page.locator('.paivitys-kortti');
    await expect(kortti).toBeVisible({ timeout: 10_000 });
    await expect(kortti).toContainText('Metsäinfo 9.9.9');
    await kortti.getByRole('button', { name: 'Myöhemmin' }).click();
    await expect(kortti).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('metsainfo.paivitys')).avain)).toBe('ios:9.9.9');
    await page.reload();
    await page.waitForTimeout(5500);
    await expect(kortti).toHaveCount(0);
});

test('Palaute ja ideat avaa Inetorin lomakkeen uuteen välilehteen ilman kiinteistötunnusta', async ({ page, context }) => {
    await context.route('https://inetor.fi/**', r => r.fulfill({ contentType: 'text/html', body: '<title>Palaute</title>' }));
    await page.goto('./');
    await expect(page.locator('.stand-header').first()).toBeAttached();
    await page.locator('[aria-label="Valikko"]:visible').first().click();
    const [lomake] = await Promise.all([
        context.waitForEvent('page'),
        page.getByRole('menuitem', { name: 'Palaute ja ideat' }).click()
    ]);
    await lomake.waitForLoadState();
    const url = new URL(lomake.url());
    expect(url.origin + url.pathname).toBe('https://inetor.fi/feedback/');
    expect(Object.fromEntries(url.searchParams)).toEqual({ app: 'metsainfo', v: expect.stringMatching(/^\d+\.\d+\.\d+$/), p: 'web', lang: 'fi' });
});
