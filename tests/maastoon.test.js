import { describe, it, expect } from 'vitest';
import '../js/vendor/index.js';
import { crsEPSG3067 } from '../js/config.js';
import {
    ruutuVali, valit, ruutuAvaimet, ylempi, kattaa, arvio, liianIso, poistettavat,
    muotoileKoko, lataa, laajenna, TilaLoppui, onTilaVirhe, RAJAT, ZOOM_MIN, ZOOM_MAX,
    nelio, sopivaZoom, ALUE_KOOT
} from '../js/maastoon/logiikka.js';

// Kuvitteellinen 1 km × 1 km alue
const B = { minX: 430000, minY: 6940000, maxX: 431000, maxY: 6941000 };

/** Leafletin oma ruutu pisteelle (sama laskenta kuin kartalla). */
function leafletRuutu(x, y, z) {
    const [lon, lat] = proj4('EPSG:3067', 'WGS84', [x, y]);
    const p = crsEPSG3067.latLngToPoint(L.latLng(lat, lon), z);
    return { x: Math.floor(p.x / 256), y: Math.floor(p.y / 256) };
}

describe('maastoon: ruutulaskenta', () => {
    it('ruutuväli vastaa Leafletin ruutuja kulmissa', () => {
        for (const z of [8, 12, 14]) {
            const v = ruutuVali(B, z);
            const sw = leafletRuutu(B.minX + 0.01, B.minY + 0.01, z);
            const ne = leafletRuutu(B.maxX - 0.01, B.maxY - 0.01, z);
            expect([v.x0, v.y1]).toEqual([sw.x, sw.y]);
            expect([v.x1, v.y0]).toEqual([ne.x, ne.y]);
        }
    });
    it('1 km² + reunus: kohtuullinen määrä ruutuja tasoilta 6–14', () => {
        const n = ruutuAvaimet(valit([laajenna(B)])).length;
        expect(n).toBeGreaterThan(100);
        expect(n).toBeLessThan(400);
    });
    it('päällekkäiset osat eivät tuo samaa ruutua kahdesti', () => {
        const a = ruutuAvaimet(valit([B]));
        const b = ruutuAvaimet(valit([B, { ...B, minX: B.minX + 10 }]));
        expect(b.length).toBe(a.length);
    });
    it('ylempi: tason 15 ruutu tason 14 neljänneksenä', () => {
        expect(ylempi({ z: 14, x: 10, y: 10 })).toBeNull();
        expect(ylempi({ z: 15, x: 21, y: 20 })).toEqual({ z: 14, x: 10, y: 10, osa: { x: 128, y: 0, koko: 128 } });
    });
    it('kattaa: vain tallennettu taso ja alue, taso 15 ylemmän kautta', () => {
        const alueet = [{ id: 'a', tasot: ['peruskartta'], osat: [B] }];
        const v = ruutuVali(B, 14);
        expect(kattaa(alueet, 'peruskartta', { z: 14, x: v.x0, y: v.y0 })).toBe(true);
        expect(kattaa(alueet, 'ortokuva', { z: 14, x: v.x0, y: v.y0 })).toBe(false);
        expect(kattaa(alueet, 'peruskartta', { z: 14, x: v.x1 + 5, y: v.y0 })).toBe(false);
        expect(kattaa(alueet, 'peruskartta', { z: 15, x: v.x0 * 2 + 1, y: v.y0 * 2 })).toBe(true);
        expect(kattaa(alueet, 'peruskartta', { z: ZOOM_MIN - 1, x: 0, y: 0 })).toBe(false);
        expect(kattaa([], 'peruskartta', { z: 14, x: v.x0, y: v.y0 })).toBe(false);
    });
});

describe('maastoon: arvio ja rajat', () => {
    it('ilmakuva vie moninkertaisesti tilaa', () => {
        const p = arvio([B], ['peruskartta']);
        const o = arvio([B], ['ortokuva']);
        expect(o.yhteensa).toBe(p.yhteensa);
        expect(o.tavut).toBeGreaterThan(5 * p.tavut);
        expect(arvio([B], ['peruskartta', 'ortokuva']).yhteensa).toBe(2 * p.yhteensa);
    });
    it('iso alue ylittää rajan', () => {
        expect(liianIso(arvio([laajenna(B)], ['peruskartta']))).toBe(false);
        const iso = { minX: 400000, minY: 6900000, maxX: 410000, maxY: 6910000 };
        expect(liianIso(arvio([iso], ['peruskartta']))).toBe(true);
        expect(RAJAT.tavut).toBeGreaterThan(0);
    });
    it('poisto säästää toisen alueen käyttämät ruudut', () => {
        const pohjat = { peruskartta: 'p/{z}/{x}/{y}', ortokuva: 'o/{z}/{x}/{y}' };
        const a = { id: 'a', tasot: ['peruskartta', 'ortokuva'], osat: [B] };
        const b = { id: 'b', tasot: ['peruskartta'], osat: [B] };
        const kaikki = ruutuAvaimet(valit([B])).length;
        const urls = poistettavat(a, [a, b], pohjat);
        // Peruskartan ruudut jäävät b:lle, ilmakuvan ruudut poistuvat
        expect(urls.every(u => u.startsWith('o/'))).toBe(true);
        expect(urls.length).toBe(kaikki);
        expect(poistettavat(a, [a], pohjat).length).toBe(2 * kaikki);
    });
    it('koko luettavaksi', () => {
        expect(muotoileKoko(850e3, 'fi-FI')).toBe('850 kt');
        expect(muotoileKoko(4.5e6, 'fi-FI')).toBe('4,5 Mt');
        expect(muotoileKoko(37e6, 'fi-FI')).toBe('37 Mt');
        expect(muotoileKoko(37e6, 'en-GB')).toBe('37 MB');
        expect(muotoileKoko(10, 'fi-FI')).toBe('1 kt');
    });
});

describe('maastoon: lataus', () => {
    const blob = () => new Blob(['x'.repeat(10)]);
    it('lataa kaikki, yrittää epäonnistuneen kerran uudelleen', async () => {
        const kerrat = new Map();
        const fetchFn = async (url) => {
            kerrat.set(url, (kerrat.get(url) || 0) + 1);
            if (url === 'b' && kerrat.get(url) === 1) throw new Error('verkko');
            if (url === 'c') return { ok: false };
            return { ok: true, blob: async () => blob() };
        };
        const tallessa = [];
        const edistys = [];
        const t = await lataa(['a', 'b', 'c', 'd'], { fetchFn, tallenna: async (u) => { tallessa.push(u); }, rinnakkain: 2, onEdistys: (e) => edistys.push(e) });
        expect(t).toEqual({ valmiit: 3, puuttuu: 1, tavut: 30, keskeytetty: false });
        expect(tallessa.sort()).toEqual(['a', 'b', 'd']);
        expect(kerrat.get('c')).toBe(2);
        expect(edistys.at(-1)).toEqual({ valmiit: 3, puuttuu: 1, yhteensa: 4 });
    });
    it('tilan loppuminen keskeyttää ja heittää TilaLoppui', async () => {
        const fetchFn = async () => ({ ok: true, blob: async () => blob() });
        let n = 0;
        const tallenna = async () => { if (++n === 2) throw new Error('QuotaExceededError'); };
        await expect(lataa(['a', 'b', 'c', 'd', 'e'], { fetchFn, tallenna, rinnakkain: 1 })).rejects.toBeInstanceOf(TilaLoppui);
        expect(n).toBe(2);
    });
    it('keskeytys pysäyttää latauksen', async () => {
        const ohjain = new AbortController();
        const fetchFn = async () => ({ ok: true, blob: async () => blob() });
        let n = 0;
        const t = await lataa(['a', 'b', 'c', 'd'], { fetchFn, tallenna: async () => { if (++n === 1) ohjain.abort(); }, rinnakkain: 1, signal: ohjain.signal });
        expect(t.keskeytetty).toBe(true);
        expect(t.puuttuu).toBe(0);
        expect(t.valmiit).toBe(1);
    });
    it('vastauksen lukuvirhe on yhden ruudun virhe, ei koko latauksen', async () => {
        let n = 0;
        const fetchFn = async (url) => ({ ok: true, blob: async () => { if (url === 'b' && ++n <= 2) throw new Error('katkesi'); return blob(); } });
        const t = await lataa(['a', 'b', 'c'], { fetchFn, tallenna: async () => {}, rinnakkain: 2 });
        expect(t).toMatchObject({ valmiit: 2, puuttuu: 1 });
    });
    it('tilavirhe erotetaan muista tallennusvirheistä', async () => {
        const fetchFn = async () => ({ ok: true, blob: async () => blob() });
        const quota = new DOMException('kiintiö', 'QuotaExceededError');
        const e = await lataa(['a'], { fetchFn, tallenna: async () => { throw quota; } }).catch(x => x);
        expect(e).toBeInstanceOf(TilaLoppui);
        expect(onTilaVirhe(e.cause)).toBe(true);
        expect(onTilaVirhe(new Error('Unexpected internal error'))).toBe(false);
    });
    it('tyhjä lista', async () => {
        expect(await lataa([], { tallenna: async () => {} })).toEqual({ valmiit: 0, puuttuu: 0, tavut: 0, keskeytetty: false });
    });
    it('taso 14 on tarkin tallennettava', () => {
        expect(ZOOM_MAX).toBe(14);
    });
});

describe('maastoon: varasto', () => {
    it('ei tuettu, jos Cache API puuttuu tai ei avaudu', async () => {
        const varasto = await import('../js/maastoon/varasto.js');
        const alkup = globalThis.caches;
        try {
            delete globalThis.caches;
            expect(await varasto.tuettu()).toBe(false);
            globalThis.caches = { open: () => Promise.reject(new Error('SecurityError')) };
            expect(await varasto.tuettu()).toBe(false);
            globalThis.caches = { open: async () => ({}) };
            expect(await varasto.tuettu()).toBe(true);
        } finally {
            if (alkup) globalThis.caches = alkup; else delete globalThis.caches;
        }
    });
});

describe('maastoon: alue', () => {
    it('neliö keskipisteen ympärille', () => {
        expect(nelio([430500, 6940500], 1000)).toEqual(B);
    });

    it('zoomtaso, jolla ruutu mahtuu näkyvään tilaan', () => {
        // 2 km 390 px:iin (85 %): resoluutio ≥ 6,03 m/px → taso 10 (8 m/px)
        expect(sopivaZoom(2000, 390)).toBe(10);
        expect(sopivaZoom(1000, 390)).toBe(11);
        // Ruutu mahtuu oikeasti valitulla tasolla
        for (const sivu of ALUE_KOOT) {
            const z = sopivaZoom(sivu, 390);
            expect(sivu / (8192 / 2 ** z)).toBeLessThanOrEqual(390 * 0.85);
        }
        expect(sopivaZoom(10, 2000)).toBe(15);
        expect(sopivaZoom(3000, 0)).toBe(ZOOM_MIN);
    });

    it('valmiit koot mahtuvat rajoihin kaikilla kartoilla erikseen ja peruskartta + ilmakuva yhdessä', () => {
        for (const sivu of ALUE_KOOT) {
            const b = [nelio([430500, 6940500], sivu)];
            expect(liianIso(arvio(b, ['peruskartta', 'ortokuva']))).toBe(false);
        }
    });
});
