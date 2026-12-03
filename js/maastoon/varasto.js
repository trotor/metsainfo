/**
 * Maastoon tallennetut alueet laitteella: ruudut ja kiinteistön tiedot Cache
 * APIssa, hakemisto localStoragessa. Kaikki tallennus tämän moduulin takana,
 * jotta varaston voi vaihtaa (esim. Capacitor Filesystem), jos Cache API ei
 * pysy iOS:ssä.
 */

const CACHE = 'metsainfo-maastoon-v1';
const HAKEMISTO = 'metsainfo.maastoon';
// Chrome hyväksyy välimuistin avaimiksi vain http(s)-osoitteet
const tietoUrl = (id) => `https://metsainfo.invalid/maastoon/${encodeURIComponent(id)}.json`;

let avoin = null;
const avaa = () => (avoin ??= caches.open(CACHE));

/** Toimiiko tallennus: Cache API on olemassa ja avautuu (WKWebView voi hylätä sen). */
export async function tuettu() {
    if (typeof caches === 'undefined') return false;
    try {
        await avaa();
        return true;
    } catch {
        avoin = null;
        return false;
    }
}

export function alueet() {
    try {
        const a = JSON.parse(localStorage.getItem(HAKEMISTO) || '[]');
        return Array.isArray(a) ? a : [];
    } catch {
        return [];
    }
}

function kirjoita(lista) {
    localStorage.setItem(HAKEMISTO, JSON.stringify(lista));
}

/** Lisää tai korvaa alueen hakemistossa (sama id = sama kiinteistö). */
export function lisaaAlue(alue) {
    kirjoita([...alueet().filter(a => a.id !== alue.id), alue]);
}

export function poistaAlueHakemistosta(id) {
    kirjoita(alueet().filter(a => a.id !== id));
}

export async function tallennaRuutu(url, blob) {
    const cache = await avaa();
    await cache.put(url, new Response(blob, { headers: { 'content-type': blob.type || 'image/png' } }));
}

/** Ruudun kuva laitteelta tai null. */
export async function ruutu(url) {
    const res = await (await avaa()).match(url);
    return res ? res.blob() : null;
}

export async function tallennaTiedot(id, tiedot) {
    const cache = await avaa();
    await cache.put(tietoUrl(id), new Response(JSON.stringify(tiedot), { headers: { 'content-type': 'application/json' } }));
}

/** { parcels, features } tai null, jos selain on poistanut tiedot. */
export async function tiedot(id) {
    const res = await (await avaa()).match(tietoUrl(id));
    return res ? res.json() : null;
}

/** Poistaa ruudut (keskeytetyn tai epäonnistuneen latauksen jäänteet). */
export async function poistaRuudut(urls) {
    const cache = await avaa();
    for (const url of urls) await cache.delete(url);
}

export async function poista(id, ruutuUrlit) {
    const cache = await avaa();
    await cache.delete(tietoUrl(id));
    for (const url of ruutuUrlit) await cache.delete(url);
    poistaAlueHakemistosta(id);
}

/** Vapaa tila tavuina tai null, jos selain ei kerro. */
export async function vapaaTila() {
    try {
        const { quota, usage } = await navigator.storage.estimate();
        return Number.isFinite(quota) ? quota - (usage || 0) : null;
    } catch {
        return null;
    }
}

/** Pyytää, ettei selain poista tallennettua tilan vähetessä (ei takuuta). */
export function pyydaPysyva() {
    navigator.storage?.persist?.().catch(() => {});
}
