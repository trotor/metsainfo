/**
 * Tarjousten tallennus vain tälle laitteelle (localStorage); mitään ei lähetetä.
 * Rakenne: { [kohdeAvain]: { pois: [kuvioAvain], tarjoukset: [tarjous] } },
 * pois = kuviot, joita tarjoukset eivät koske.
 */

export const KEY = 'metsainfo.tarjoukset';

export const tyhjaKohde = () => ({ pois: [], tarjoukset: [] });

function lueKaikki(storage) {
    try {
        const o = JSON.parse(storage?.getItem(KEY) || '{}');
        return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
    } catch {
        return {};
    }
}

export function lueKohde(avain, storage = globalThis.localStorage) {
    const k = avain ? lueKaikki(storage)[avain] : null;
    return {
        pois: Array.isArray(k?.pois) ? k.pois.map(String) : [],
        tarjoukset: Array.isArray(k?.tarjoukset) ? k.tarjoukset.filter(t => t && t.id) : []
    };
}

/** Palauttaa false, jos tallennus ei onnistunut (tiedot jäävät tämän istunnon ajaksi). */
export function tallennaKohde(avain, kohde, storage = globalThis.localStorage) {
    if (!avain) return false;
    const kaikki = lueKaikki(storage);
    if (kohde.tarjoukset.length || kohde.pois.length) kaikki[avain] = kohde;
    else delete kaikki[avain];
    try {
        storage.setItem(KEY, JSON.stringify(kaikki));
        return true;
    } catch {
        return false;
    }
}
