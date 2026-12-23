// Leveä asettelu (#47): iPad vaakatasossa ja avattu Duo. Vain tablettiprojektissa
// (kosketus); koko asetetaan testissä.
import { test, expect } from '@playwright/test';

const IPAD = { width: 1180, height: 820 };
const DUO = { width: 951, height: 669 };

test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'tabletti', 'vain kosketusnäyttö');
    await page.addInitScript(() => localStorage.setItem('metsainfo.esittely', 'ohitettu'));
    testInfo.virheet = [];
    page.on('pageerror', e => testInfo.virheet.push(e.message));
    page.on('console', m => { if (m.type() === 'error') testInfo.virheet.push(m.text()); });
});

test.afterEach(async ({}, testInfo) => {
    expect(testInfo.virheet ?? [], 'JS-virheet sivulla').toEqual([]);
});

async function avaa(page, koko) {
    await page.setViewportSize(koko);
    await page.goto('./');
    await expect(page.locator('.stand-header')).toHaveCount(12);
}
const valilehti = (page, nimi) => page.locator(`.tabbar button[data-tab="${nimi}"]`).click();
const laatikko = (page, valitsin) => page.locator(valitsin).boundingBox();
const kuvio = (page, i) => page.locator(`.stand-item[data-index="${i}"] .stand-header`);
const TIEDOT = '.stand-item.expanded .stand-details';

/** Korostetun kuvion keskikohta näytöllä. */
const korostus = (page) => page.evaluate(() => {
    const el = [...document.querySelectorAll('.leaflet-overlay-pane path, .leaflet-pane path')]
        .find(p => ['#f39c12', '#e67e22', '#ff7800'].includes((p.getAttribute('stroke') || '').toLowerCase()) && p.getBoundingClientRect().width > 0);
    const r = el?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
});

test('kuvion tiedot listan vieressä, yksi kerrallaan, kartta näkyvissä', async ({ page }) => {
    await avaa(page, IPAD);
    await valilehti(page, 'stands');
    await kuvio(page, 1).click();
    await kuvio(page, 2).click();
    await expect(page.locator('.stand-item.expanded')).toHaveCount(1);
    const paneeli = await laatikko(page, '#info-panel');
    const tiedot = await laatikko(page, TIEDOT);
    expect(tiedot.x).toBeGreaterThanOrEqual(paneeli.x + paneeli.width);
    expect(IPAD.width - tiedot.x - tiedot.width).toBeGreaterThan(300);
    await expect(page.locator('.stand-item.expanded .stand-side-head')).toContainText('Kuvio 3');
    await page.waitForTimeout(700);
    const k = await korostus(page);
    expect(k.x).toBeGreaterThan(tiedot.x + tiedot.width);
    expect(k.x).toBeLessThan(IPAD.width);
    // Sulkupainike sulkee palstan
    await page.locator('.stand-item.expanded .stand-side-head button').click();
    await expect(page.locator('.stand-item.expanded')).toHaveCount(0);
});

test('hinta-arvio yhteenvedon vieressä, pienennys piilottaa sen', async ({ page }) => {
    await avaa(page, IPAD);
    await valilehti(page, 'arvio');
    await expect(page.locator('.tab-panel[data-tab="summary"]')).toBeVisible();
    const paneeli = await laatikko(page, '#info-panel');
    expect((await laatikko(page, '.tab-panel[data-tab="arvio"]')).x).toBeGreaterThanOrEqual(paneeli.x + paneeli.width);
    await page.locator('#close-panel').click();
    await expect(page.locator('.tab-panel[data-tab="arvio"]')).toBeHidden();
});

test('kortti toisessa palstassa, sulkeminen palauttaa kuvion tiedot', async ({ page }) => {
    await avaa(page, IPAD);
    await valilehti(page, 'stands');
    await kuvio(page, 2).click();
    const tiedot = await laatikko(page, TIEDOT);
    await page.locator('.tyokalut-control a').click();
    await page.locator('[data-tool="mittaus"]').click();
    expect((await laatikko(page, '.mittaus-kortti')).x).toBe(tiedot.x);
    await expect(page.locator(TIEDOT)).toBeHidden();
    await page.locator('.mittaus-kortti [data-close]').click();
    await expect(page.locator(TIEDOT)).toBeVisible();
});

test('avattu Duo: puoliväliin ei osu painikkeita', async ({ page }) => {
    await avaa(page, DUO);
    const osumat = () => page.evaluate((x) => [...document.querySelectorAll('button, a, select, input')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width && r.left < x && r.right > x && el.checkVisibility({ visibilityProperty: true });
    }).map(el => el.id || el.className || el.textContent.trim()), DUO.width / 2);
    expect(await osumat()).toEqual([]);
    await page.locator('.tyokalut-control a').click();
    await page.locator('[data-tool="mittaus"]').click();
    expect(await osumat()).toEqual([]);
    await page.locator('.mittaus-kortti [data-close]').click();
    await page.locator('#close-panel').click();
    expect(await osumat()).toEqual([]);
});

test('kuvio säilyy ja pysyy näkyvissä, kun koko vaihtuu', async ({ page }) => {
    await avaa(page, { width: 820, height: 1180 });
    await valilehti(page, 'stands');
    await kuvio(page, 0).click();
    await kuvio(page, 2).evaluate(e => e.click());
    await expect(page.locator('.stand-item.expanded')).toHaveCount(2);
    for (const koko of [IPAD, { width: 590, height: 820 }, IPAD, DUO, { width: 669, height: 951 }, IPAD]) {
        await page.setViewportSize(koko);
        await page.waitForTimeout(900);
        await expect(page.locator('.stand-item.expanded')).toHaveCount(1);
        await expect(page.locator('.stand-item[data-index="2"]')).toHaveClass(/expanded/);
        const k = await korostus(page);
        expect(k.x, JSON.stringify(koko)).toBeGreaterThan(0);
        expect(k.x, JSON.stringify(koko)).toBeLessThan(koko.width);
        if (koko === IPAD) {
            const t = await laatikko(page, TIEDOT);
            expect(k.x).toBeGreaterThan(t.x + t.width);
        }
    }
});

for (const tila of ['piilossa', 'pienennetty']) {
    test(`paneeli ${tila}: kortti vasemmassa palstassa, nauha ja kartta vapaina`, async ({ page }) => {
        await avaa(page, IPAD);
        if (tila === 'piilossa') {
            await page.locator('#sheet-menu-btn').click();
            await page.locator('#sheet-menu [data-action="clear"]').click();
            await expect(page.locator('#info-panel')).toBeHidden();
        } else {
            await page.locator('#close-panel').click();
        }
        await page.locator('.tyokalut-control a').click();
        await page.locator('[data-tool="lahihaku"]').click();
        await page.waitForTimeout(400);
        const kortti = await laatikko(page, '.lahihaku-kortti');
        expect(kortti.x).toBe(8);
        expect(kortti.y + kortti.height).toBeLessThanOrEqual(IPAD.height);
        const yla = await laatikko(page, tila === 'piilossa' ? '#search-control' : '#info-panel');
        expect(kortti.y).toBeGreaterThanOrEqual(yla.y + yla.height);
        const nauha = await page.locator('#map-strip').boundingBox();
        if (nauha) expect(nauha.x).toBeGreaterThanOrEqual(kortti.x + kortti.width);
        if (tila === 'pienennetty') {
            // Paneelin avaaminen siirtää kortin viereen
            await page.locator('#sheet-peek .peek-id').click();
            await page.waitForTimeout(400);
            const p = await laatikko(page, '#info-panel');
            expect((await laatikko(page, '.lahihaku-kortti')).x).toBeGreaterThanOrEqual(p.x + p.width);
        }
    });
}
