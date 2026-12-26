import { describe, it, expect, beforeEach, vi } from 'vitest';
import { emptyTable } from '../js/pricing/prices.js';
import { asetaHinta, csvSolu, esimerkkitarjoukset, kohdeAvain, kuvioAvain, laskeTarjous, vertaile, vertailuCsv } from '../js/tarjoukset/logiikka.js';
import { KEY, lueKohde, tallennaKohde } from '../js/tarjoukset/varasto.js';
import { TEKSTIT } from '../js/tarjoukset/teksti.js';

const share = vi.hoisted(() => vi.fn());
vi.mock('../js/platform/share.js', () => ({ shareTextFile: share }));
vi.mock('../js/platform/purchases.js', () => ({
    PRODUCT_ID: 'testi',
    purchases: { isAvailable: () => true, isEntitled: () => true, onChange: () => () => {} }
}));
const hinnasto = vi.hoisted(() => ({ hae: null, omat: {} }));
vi.mock('../js/platform/prices.js', () => ({
    lookupKunta: () => Promise.resolve(null),
    fetchPrices: () => hinnasto.hae(),
    loadCachedPrices: () => null,
    loadOverrides: () => hinnasto.omat,
    saveOverrides: (o) => { hinnasto.omat = o; }
}));
const { initEstimate } = await import('../js/ui/estimate.js');

const rivi = (assortment, volume, price) => ({ method: 'uudistus', species: 'manty', assortment, volume, price, value: price === null ? null : volume * price });
const tarjous = (id, tukki, kuitu) => {
    let hinnat = {};
    if (tukki !== undefined) hinnat = asetaHinta(hinnat, rivi('tukki'), tukki);
    if (kuitu !== undefined) hinnat = asetaHinta(hinnat, rivi('kuitu'), kuitu);
    return { id, nimi: id, hinnat };
};

describe('tarjousten laskenta', () => {
    const rivit = [rivi('tukki', 100, 80), rivi('kuitu', 50, 20)];

    it('summa ja ero alueen hintoihin', () => {
        expect(laskeTarjous(rivit, tarjous('A', 85, 18))).toMatchObject({ summa: 9400, maara: 150, puuttuu: 0, ero: 400 });
    });
    it('puuttuvaa hintaa ei täydennetä, ja ero lasketaan vain hinnoitelluista eristä', () => {
        expect(laskeTarjous(rivit, tarjous('A', 85))).toMatchObject({ summa: 8500, puuttuu: 1, ero: 500 });
    });
    it('nolla on hinta, ei puuttuva', () => {
        expect(laskeTarjous(rivit, tarjous('A', 85, 0))).toMatchObject({ puuttuu: 0, summa: 8500 });
    });
    it('suurin on suurin täysi tarjous, ei vajaa', () => {
        const v = vertaile(rivit, [tarjous('A', 80, 20), tarjous('vajaa', 400), tarjous('B', 85, 20)]);
        expect(v.tulokset.map(t => t.tarjous.id)).toEqual(['B', 'A', 'vajaa']);
        expect(v).toMatchObject({ suurin: 'B', etumatka: 500 });
    });
    it('yksi tai yhtä suuret tarjoukset: ei suurinta', () => {
        expect(vertaile(rivit, [tarjous('A', 80, 20)]).suurin).toBeNull();
        expect(vertaile(rivit, [tarjous('A', 80, 20), tarjous('B', 80, 20)]).suurin).toBeNull();
    });
    it('ilman alueen hintoja tarjoukset vertautuvat keskenään', () => {
        const v = vertaile([rivi('tukki', 100, null)], [tarjous('A', 80), tarjous('B', 82)]);
        expect(v.suurin).toBe('B');
        expect(v.tulokset[0].ero).toBeNull();
    });
    it('esimerkkitarjoukset ovat täysiä', () => {
        expect(vertaile(rivit, esimerkkitarjoukset(rivit, ['A', 'B'])).tulokset.every(t => t.puuttuu === 0)).toBe(true);
    });
});

describe('tallennus', () => {
    beforeEach(() => localStorage.clear());
    it('avaimet: kiinteistö, valinta järjestyksestä riippumatta, muuten ei tallenneta', () => {
        const f = (id) => ({ id, properties: {} });
        expect(kohdeAvain({ reference: '999', features: [] })).toBe('k:999');
        expect(kohdeAvain({ valinta: true, features: [f('b'), f('a')] })).toBe(kohdeAvain({ valinta: true, features: [f('a'), f('b')] }));
        expect(kohdeAvain({ reference: null, features: [] })).toBeNull();
        expect(tallennaKohde(null, { pois: [], tarjoukset: [tarjous('A', 1)] })).toBe(false);
        expect(localStorage.getItem(KEY)).toBeNull();
    });
    it('sama kuvio WFS:stä ja REST:stä saa saman avaimen', () => {
        expect(kuvioAvain({ id: 'stand.742', properties: {} })).toBe('742');
        expect(kuvioAvain({ properties: { STANDID: 742 } })).toBe('742');
        expect(kuvioAvain({ properties: { STANDNUMBER: 3 } })).toBe('n3');
    });
    it('kohteet erillään, tyhjä poistuu, rikkinäinen data ei kaada', () => {
        tallennaKohde('k:1', { pois: ['x'], tarjoukset: [tarjous('A', 80)] });
        expect(lueKohde('k:1').tarjoukset).toHaveLength(1);
        expect(lueKohde('k:2').tarjoukset).toHaveLength(0);
        tallennaKohde('k:1', { pois: [], tarjoukset: [] });
        expect(localStorage.getItem(KEY)).toBe('{}');
        localStorage.setItem(KEY, '{rikki');
        expect(lueKohde('k:1')).toEqual({ pois: [], tarjoukset: [] });
    });
});

describe('jaettava vertailu', () => {
    it('suojaa ostajan nimen', () => {
        expect(csvSolu('A;B "C"')).toBe('"A;B ""C"""');
        expect(csvSolu('=1+1')).toBe("'=1+1");
    });
    it('sisältää hinnat, summat ja puuttuvat', () => {
        const rivit = [rivi('tukki', 100, 80), rivi('kuitu', 50, 20)];
        const csv = vertailuCsv({ kohde: '999-1-1-1', hinnat: 'x', kuviot: '1, 2', rivit, tulokset: vertaile(rivit, [tarjous('A', 85.5)]).tulokset, nimi: t => t.nimi, lajinimi: r => r.assortment, C: TEKSTIT.fi.csv });
        expect(csv).toContain('tukki;100;80,00;85,50');
        expect(csv).toContain('kuitu;50;20,00;\n');
        expect(csv).toContain('Yhteensä (€);150;9000;8550');
        expect(csv).toContain('Puuttuvia hintoja;;;1');
    });
});

describe('osio Arvio-välilehdellä', () => {
    const kuvio = (id, extra = {}) => ({ id, properties: { STANDNUMBER: id, AREA: 1, SAWLOGVOLUME: 100, PULPWOODVOLUME: 0, PROPORTIONPINE: 1, CUTTINGTYPE: 5, CUTTINGPROPOSALYEAR: 2030, ...extra } });
    const flush = () => new Promise(r => setTimeout(r, 0));
    const $ = (q) => document.querySelector(q);
    const kirjoita = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const avaa = async (ref = 'A', features = [kuvio(1), kuvio(2)]) => {
        initEstimate(null, { features, parcel: { properties: { nationalCadastralReference: ref, priceRegion: 'lappi' } }, label: ref });
        await flush();
        $('[data-trj="auki"]').click();
    };
    const lisaa = (nimi, hinta) => {
        $('[data-trj="lisaa"]').click();
        kirjoita($('.trj-nimikentta'), nimi);
        kirjoita($('.trj-hinta'), hinta);
        $('[data-trj="valmis"]').click();
    };
    const teksti = () => $('.trj').textContent.replace(/\s+/g, ' ');

    beforeEach(() => {
        localStorage.clear();
        share.mockClear();
        hinnasto.omat = {};
        const table = emptyTable();
        table.uudistus.manty = { tukki: 80, kuitu: 20 };
        hinnasto.hae = () => Promise.resolve({ period: '', periodLabel: 'vko 1', source: 'testi', fetchedAt: Date.now(), table, filled: [] });
        document.body.innerHTML = '<div class="estimate-root" data-ctx="parcel"></div>';
    });

    it('kaksi tarjousta: suurin merkitään, tiedot säilyvät ja pysyvät omalla kiinteistöllään', async () => {
        await avaa();
        expect(document.querySelectorAll('.trj-hinta')).toHaveLength(0);
        lisaa('<b>Yhtiö</b>', '85');
        lisaa('Toinen', '82,5');
        expect($('.trj-tarjous.suurin').textContent).toContain('<b>Yhtiö</b>');
        expect($('.trj-nimi b')).toBeNull();
        expect(teksti()).toContain('500 € enemmän kuin seuraava');
        expect(teksti()).toContain('1 000 € yli alueen hintojen');
        await avaa('B');
        expect($('.trj-tarjous')).toBeNull();
        await avaa('A');
        expect(document.querySelectorAll('.trj-tarjous')).toHaveLength(2);
        // Omat hinnat eivät muutu
        expect(hinnasto.omat).toEqual({});
    });

    it('omat hinnat eivät muuta vertailukohtaa', async () => {
        hinnasto.omat = { uudistus: { manty: { tukki: 200 } } };
        await avaa();
        expect($('.trj-alue').textContent.replace(/\s+/g, ' ')).toContain('16 000 €');
    });

    it('kuvion poisjättö pienentää määrää ja säilyy', async () => {
        await avaa();
        $('[data-trj="kuviot"]').click();
        const box = $('[data-trj-kuvio="1"]');
        box.checked = false;
        box.dispatchEvent(new Event('change', { bubbles: true }));
        expect(teksti()).toContain('Mukana 1/2 kuviota, n. 100 m³');
        await avaa('B');
        await avaa('A');
        expect(teksti()).toContain('Mukana 1/2');
    });

    it('kesken kirjoittamisen valmistuva hintahaku ei vie kohdistusta eikä syötettyä', async () => {
        let valmis;
        const hinnat = await hinnasto.hae();
        hinnasto.hae = () => new Promise(r => { valmis = () => r(hinnat); });
        await avaa();
        $('[data-trj="lisaa"]').click();
        const el = $('.trj-hinta');
        el.focus();
        el.value = '85';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        valmis();
        await flush();
        expect(document.activeElement).toBe(el);
        expect($('.trj-aluehinta:not(th)').textContent).toBe('–');
        // Kentästä poistuttua alueen hinta tulee näkyviin ja syötetty säilyy
        el.blur();
        await new Promise(r => setTimeout(r, 450));
        expect($('.trj-hinta').value).toBe('85,00');
        expect($('.trj-aluehinta:not(th)').textContent).toBe('80,00');
    });

    it('virheellinen hinta merkitään, tyhjä tarjous katoaa, poisto vahvistetaan', async () => {
        await avaa();
        $('[data-trj="lisaa"]').click();
        kirjoita($('.trj-hinta'), 'abc');
        expect($('.trj-virhe').hidden).toBe(false);
        $('[data-trj="valmis"]').click();
        expect($('.trj-tarjous')).toBeNull();
        lisaa('X', '85');
        $('[data-trj="muokkaa"]').click();
        $('[data-trj="poista"]').click();
        expect($('.trj-tarjous')).not.toBeNull();
        $('[data-trj="poista"]').click();
        expect($('.trj-tarjous')).toBeNull();
    });

    it('jakaa vertailun, ei hakkuita -teksti', async () => {
        await avaa();
        lisaa('X', '85');
        $('[data-trj="jaa"]').click();
        expect(share.mock.calls[0][0]).toBe('tarjousvertailu_A.csv');
        expect(share.mock.calls[0][1]).toContain('X');
        await avaa('C', [kuvio(1, { CUTTINGTYPE: undefined })]);
        expect(teksti()).toContain('niitä ei ole täällä');
        expect($('[data-trj="lisaa"]')).toBeNull();
    });
});
