// Tarjousvertailu Arvio-välilehdellä ostettuna (kehityspalvelimen osto-valmius), kaikissa asetteluissa
import { test, expect } from '@playwright/test';

test.setTimeout(20_000);

// Hinnat välimuistiin, jottei testi hae niitä Luken palvelusta
test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
        const table = {};
        for (const [m, tukki] of [['uudistus', 80], ['harvennus', 65], ['ensiharvennus', 50]]) {
            table[m] = {};
            for (const s of ['manty', 'kuusi', 'koivu']) table[m][s] = { tukki, kuitu: 22 };
        }
        localStorage.setItem('metsainfo.hinnat.keski-suomi', JSON.stringify({ region: 'keski-suomi', period: '2026W51', periodLabel: 'vko 51/2026', source: 'testi', fetchedAt: Date.now(), table, filled: [] }));
    });
});

/** Arvio näkyviin: työpöydällä aina, puhelimessa paneeli ensin auki. */
async function avaaArvio(page) {
    if (test.info().project.name === 'työpöytä') return;
    if (test.info().project.name === 'puhelin') await page.locator('#sheet-handle').click();
    await page.locator('.tabbar [data-tab="arvio"]').click();
}

test('kaksi tarjousta vertautuvat, säilyvät ja mahtuvat näytölle', async ({ page }) => {
    const virheet = [];
    page.on('pageerror', e => virheet.push(e.message));
    await page.addInitScript(() => {
        localStorage.setItem('metsainfo.esittely', 'ohitettu');
        localStorage.setItem('metsainfo.esittely.osto', '1');
        localStorage.setItem('metsainfo.devOstot', '1');
    });
    await page.goto('./');
    const osio = page.locator('.estimate-root[data-ctx="parcel"] .trj');
    const avaa = async () => {
        await avaaArvio(page);
        await osio.locator('[data-trj="auki"]').click();
    };
    await avaaArvio(page);
    await page.locator('.estimate-root[data-ctx="parcel"] [data-est="paywall"]').click();
    await page.locator('#paywall .pw-buy').click();
    await osio.locator('[data-trj="auki"]').click();
    for (const [nimi, hinta] of [['Ensimmäinen', '60'], ['Toinen', '61,5']]) {
        await osio.locator('[data-trj="lisaa"]').click();
        await expect(osio.locator('.trj-nimikentta')).toBeFocused();
        await page.keyboard.type(nimi);
        const kentat = osio.locator('.trj-hinta');
        for (let i = 0; i < await kentat.count(); i++) {
            await page.keyboard.press('Tab');
            await expect(kentat.nth(i)).toBeFocused(); // kohdistus säilyy kentästä toiseen
            await page.keyboard.type(hinta);
        }
        if (process.env.KUVAT) await page.screenshot({ path: `${process.env.KUVAT}/lomake-${test.info().project.name}.png` });
        await osio.locator('[data-trj="valmis"]').click();
    }
    await expect(osio.locator('.trj-tarjous.suurin')).toContainText('Toinen');
    await osio.scrollIntoViewIfNeeded();
    if (process.env.KUVAT) await page.screenshot({ path: `${process.env.KUVAT}/tulos-${test.info().project.name}.png` });
    expect(await osio.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

    await page.reload();
    await avaa();
    await expect(osio.locator('.trj-tarjous')).toHaveCount(2);
    expect(virheet).toEqual([]);
});

test('esimerkkimetsässä on kaksi kuvitteellista tarjousta', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('metsainfo.esittely', 'ohitettu'));
    await page.goto('./');
    await avaaArvio(page);
    await page.locator('.estimate-root[data-ctx="parcel"] [data-est="demo"]').click();
    const osio = page.locator('#demo-view .trj');
    await expect(osio.locator('.trj-tarjous')).toHaveCount(2);
    await osio.scrollIntoViewIfNeeded();
    if (process.env.KUVAT) await page.screenshot({ path: `${process.env.KUVAT}/demo-${test.info().project.name}.png` });
    const lataus = page.waitForEvent('download');
    await osio.locator('[data-trj="jaa"]').click();
    expect((await lataus).suggestedFilename()).toMatch(/^tarjousvertailu_.*\.csv$/);
    expect(await page.evaluate(() => localStorage.getItem('metsainfo.tarjoukset'))).toBeNull();
});
