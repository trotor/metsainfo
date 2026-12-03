/**
 * Maastoon ilman verkkoa (#44): puhdas logiikka. Ruutulaskenta EPSG:3067-
 * ruudukossa (sama kuin crsEPSG3067, js/config.js), arviot, rajat ja lataus.
 */

export const ORIGIN = [-548576, 8388608];
export const RUUTU_PX = 256;
export const ZOOM_MIN = 6;
/** Tallennettava tarkin taso; taso 15 koostetaan tästä (Kapsin taso 15 on tason 14
 * suurennos: keskimääräinen ero alle 1/255 kaikilla tasoilla, tarkistettu 3.12.2026). */
export const ZOOM_MAX = 14;
export const REUNUS_M = 200;
export const RAJAT = { ruudut: 3000, tavut: 150e6 };
/** Mitattu keskikoko (tavua) ruutua kohden, Kapsi 3.12.2026. */
export const RUUTU_KOKO = { peruskartta: 20000, taustakartta: 7000, ortokuva: 150000 };
export const TASOT = ['peruskartta', 'taustakartta', 'ortokuva'];
/** Alueen valmiit koot (neliön sivu metreinä). */
export const ALUE_KOOT = [1000, 2000, 3000];
/** Kartan tarkin zoomtaso (js/app.js maxZoom). */
const KARTTA_ZOOM_MAX = 15;

export const resoluutio = (z) => 8192 / 2 ** z;

/** Ruudun sivu metreinä tasolla z. */
const sivu = (z) => RUUTU_PX * resoluutio(z);

export function laajenna(b, m = REUNUS_M) {
    return { minX: b.minX - m, minY: b.minY - m, maxX: b.maxX + m, maxY: b.maxY + m };
}

/** Neliö, jonka keskipiste on [x, y] (EPSG:3067) ja sivu metreinä. */
export function nelio([x, y], sivuM) {
    const h = sivuM / 2;
    return { minX: x - h, minY: y - h, maxX: x + h, maxY: y + h };
}

/** Tarkin zoomtaso, jolla sivuM-neliö mahtuu px-levyiseen tilaan (osuus jättää reunat). */
export function sopivaZoom(sivuM, px, osuus = 0.85) {
    if (!(px > 0)) return ZOOM_MIN;
    const z = Math.floor(Math.log2((8192 * px * osuus) / sivuM));
    return Math.max(ZOOM_MIN, Math.min(KARTTA_ZOOM_MAX, z));
}

/** Rajauslaatikon (EPSG:3067) ruudut tasolla z: { z, x0, x1, y0, y1 } (rajat mukaan lukien). */
export function ruutuVali(b, z) {
    const s = sivu(z);
    return {
        z,
        x0: Math.floor((b.minX - ORIGIN[0]) / s),
        x1: Math.floor((b.maxX - ORIGIN[0]) / s),
        y0: Math.floor((ORIGIN[1] - b.maxY) / s),
        y1: Math.floor((ORIGIN[1] - b.minY) / s)
    };
}

/** Kaikkien laatikoiden ruutuvälit tasoilta zMin…zMax. */
export function valit(laatikot, zMin = ZOOM_MIN, zMax = ZOOM_MAX) {
    const out = [];
    for (const b of laatikot) for (let z = zMin; z <= zMax; z++) out.push(ruutuVali(b, z));
    return out;
}

const sisalla = (v, c) => c.z === v.z && c.x >= v.x0 && c.x <= v.x1 && c.y >= v.y0 && c.y <= v.y1;

/** Ruudut ilman toistoja ("z/x/y"), vaikka osien välit menisivät päällekkäin. */
export function ruutuAvaimet(vs) {
    const set = new Set();
    for (const v of vs) {
        for (let x = v.x0; x <= v.x1; x++) for (let y = v.y0; y <= v.y1; y++) set.add(`${v.z}/${x}/${y}`);
    }
    return [...set];
}

export const avaimesta = (k) => { const [z, x, y] = k.split('/').map(Number); return { z, x, y }; };

export const ruutuUrl = (pohja, { z, x, y }) => pohja.replace('{z}', z).replace('{x}', x).replace('{y}', y);

/**
 * Tarkemman tason ruutu ylemmän tason ruudusta: { z, x, y } tallennetulla
 * tasolla ja osa { x, y, koko } pikseleinä. null, jos z ≤ zMax.
 */
export function ylempi({ z, x, y }, zMax = ZOOM_MAX) {
    if (z <= zMax) return null;
    const d = z - zMax;
    const n = 2 ** d;
    const koko = RUUTU_PX / n;
    return {
        z: zMax,
        x: Math.floor(x / n),
        y: Math.floor(y / n),
        osa: { x: (((x % n) + n) % n) * koko, y: (((y % n) + n) % n) * koko, koko }
    };
}

/** Onko ruutu (tai tarkemmalla tasolla sen ylempi ruutu) jonkin alueen tasolla tallessa. */
export function kattaa(alueet, avain, c) {
    const p = ylempi(c) || c;
    if (p.z < ZOOM_MIN) return false;
    return alueet.some(a => a.tasot.includes(avain) && a.osat.some(b => sisalla(ruutuVali(b, p.z), p)));
}

/** Arvio: { ruudut: { taso: n }, yhteensa, tavut } valituille tasoille. */
export function arvio(laatikot, tasot) {
    const n = ruutuAvaimet(valit(laatikot)).length;
    const ruudut = Object.fromEntries(tasot.map(t => [t, n]));
    return {
        ruudut,
        yhteensa: n * tasot.length,
        tavut: tasot.reduce((s, t) => s + n * (RUUTU_KOKO[t] ?? 0), 0)
    };
}

export const liianIso = (a) => a.yhteensa > RAJAT.ruudut || a.tavut > RAJAT.tavut;

/** Poistettavan alueen ruutu-URL:t, joita mikään muu tallennettu alue ei käytä. */
export function poistettavat(alue, muut, pohjat) {
    const out = [];
    for (const taso of alue.tasot) {
        const muutTasolla = muut.filter(m => m.id !== alue.id && m.tasot.includes(taso));
        for (const k of ruutuAvaimet(valit(alue.osat))) {
            const c = avaimesta(k);
            if (!muutTasolla.some(m => m.osat.some(b => sisalla(ruutuVali(b, c.z), c)))) out.push(ruutuUrl(pohjat[taso], c));
        }
    }
    return out;
}

/** Koko luettavaksi: '850 kt' / '12 Mt' / '1,2 Gt' (fi), muuten kB/MB/GB (10⁶ tavua). */
export function muotoileKoko(tavut, locale = 'fi-FI') {
    const f = (v, d) => v.toLocaleString(locale, { maximumFractionDigits: d });
    const yks = String(locale).startsWith('fi') ? ['kt', 'Mt', 'Gt'] : ['kB', 'MB', 'GB'];
    if (tavut < 1e6) return `${f(Math.max(1, Math.round(tavut / 1e3)), 0)} ${yks[0]}`;
    if (tavut < 1e9) return `${f(tavut / 1e6, tavut < 1e7 ? 1 : 0)} ${yks[1]}`;
    return `${f(tavut / 1e9, 1)} ${yks[2]}`;
}

/** Tallennus epäonnistui (tila loppui tai varasto ei toimi); cause: alkuperäinen virhe. */
export class TilaLoppui extends Error {}

/** Onko virhe tallennustilan loppuminen (eri selaimilla eri nimet). */
export const onTilaVirhe = (e) => /quota/i.test(`${e?.name} ${e?.message}`);

/**
 * Lataa osoitteet ja tallentaa ne. rinnakkain hakua kerrallaan, epäonnistunut
 * yritetään kerran uudelleen. Jos tallenna heittää (tila loppui), lataus
 * keskeytyy ja heittää TilaLoppui. signal: keskeytys (AbortSignal).
 * Palauttaa { valmiit, puuttuu, tavut, keskeytetty }.
 */
export async function lataa(urls, { fetchFn = (...a) => fetch(...a), tallenna, rinnakkain = 4, signal, onEdistys = () => {} }) {
    let i = 0, valmiit = 0, puuttuu = 0, tavut = 0, tilaVirhe = null;
    const yksi = async (url) => {
        for (let yritys = 0; yritys < 2; yritys++) {
            if (signal?.aborted || tilaVirhe) return;
            let blob;
            try {
                const res = await fetchFn(url, { signal });
                if (!res.ok) continue;
                blob = await res.blob();
            } catch {
                continue;
            }
            try {
                await tallenna(url, blob);
            } catch (e) {
                tilaVirhe = e;
                return;
            }
            valmiit++;
            tavut += blob.size;
            return;
        }
        if (!signal?.aborted && !tilaVirhe) puuttuu++;
    };
    const tyolainen = async () => {
        while (i < urls.length && !signal?.aborted && !tilaVirhe) {
            await yksi(urls[i++]);
            onEdistys({ valmiit, puuttuu, yhteensa: urls.length });
        }
    };
    await Promise.all(Array.from({ length: Math.min(rinnakkain, urls.length) }, tyolainen));
    if (tilaVirhe) throw new TilaLoppui(String(tilaVirhe?.message || tilaVirhe), { cause: tilaVirhe });
    return { valmiit, puuttuu, tavut, keskeytetty: Boolean(signal?.aborted) };
}
