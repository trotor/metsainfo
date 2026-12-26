/**
 * Tarjousvertailun laskenta (puhtaita funktioita). Tarjoukset lasketaan samoilla
 * määrillä: rivit = estimateParcel(...).assortments verkon hinnoilla
 * ({ method, species, assortment, volume, price }).
 *
 * Tarjous: { id, nimi, hinnat: { hakkuutapa: { puulaji: { tukki?, kuitu? } } } }
 */

import { cuttingMethod } from '../pricing/estimate.js';

/** Kuvion pysyvä tunnus: WFS:n feature.id "stand.742" ja REST:n STANDID 742 ovat sama kuvio. */
export function kuvioAvain(f) {
    const id = String(f.id ?? '').split('.').pop();
    return id || String(f.properties?.STANDID ?? `n${f.properties?.STANDNUMBER ?? ''}`);
}

/** Tallennuksen avain: kiinteistö tunnuksella, valinta kuviojoukolla, muuten null (vain muistissa). */
export function kohdeAvain({ reference, valinta, features }) {
    if (valinta) return features.length ? `v:${features.map(kuvioAvain).sort().join(',')}` : null;
    return reference ? `k:${reference}` : null;
}

/** Kuviot, joilla on hakkuuehdotus. */
export const hakkuukuviot = (features) => features.filter(f => cuttingMethod(f.properties?.CUTTINGTYPE));

export const tarjousHinta = (tarjous, r) => {
    const v = tarjous.hinnat?.[r.method]?.[r.species]?.[r.assortment];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

/** Uusi hinnat-olio, jossa yksi hinta on asetettu tai (null) poistettu. */
export function asetaHinta(hinnat, { method, species, assortment }, arvo) {
    // Ei structuredClonea: iOS 15.0–15.3 ei tunne sitä
    const out = JSON.parse(JSON.stringify(hinnat || {}));
    if (arvo === null) {
        if (out[method]?.[species]) delete out[method][species][assortment];
        return out;
    }
    out[method] ??= {};
    out[method][species] ??= {};
    out[method][species][assortment] = arvo;
    return out;
}

/**
 * Yhden tarjouksen summa. Puuttuvaa hintaa ei täydennetä. ero = summa − samat
 * erät alueen hinnoilla, tai null, jos alueen hinta puuttuu tai mitään ei ole hinnoiteltu.
 */
export function laskeTarjous(rivit, tarjous) {
    let summa = 0;
    let maara = 0;
    let alue = 0;
    let alueTiedossa = true;
    let puuttuu = 0;
    for (const r of rivit) {
        const hinta = tarjousHinta(tarjous, r);
        if (hinta === null) { puuttuu++; continue; }
        summa += r.volume * hinta;
        maara += r.volume;
        if (r.price === null) alueTiedossa = false;
        else alue += r.volume * r.price;
    }
    return { tarjous, summa, maara, puuttuu, tyhja: maara === 0, ero: maara > 0 && alueTiedossa ? summa - alue : null };
}

/**
 * Tarjoukset suurimmasta pienimpään, vajaat viimeisinä syöttöjärjestyksessä.
 * suurin = tarjouksen id, kun vähintään kaksi täyttä tarjousta ja ero on todellinen.
 */
export function vertaile(rivit, tarjoukset) {
    const tulokset = tarjoukset.map(t => laskeTarjous(rivit, t));
    const taydet = tulokset.filter(t => !t.tyhja && t.puuttuu === 0).sort((a, b) => b.summa - a.summa);
    const vajaat = tulokset.filter(t => t.tyhja || t.puuttuu > 0);
    const suurin = taydet.length > 1 && taydet[0].summa - taydet[1].summa >= 5 ? taydet[0].tarjous.id : null;
    return { tulokset: [...taydet, ...vajaat], suurin, etumatka: suurin ? taydet[0].summa - taydet[1].summa : 0 };
}

/** Esimerkkimetsän kuvitteelliset tarjoukset: toinen maksaa tukista, toinen kuidusta. */
export function esimerkkitarjoukset(rivit, nimet) {
    const erot = [{ tukki: 2, kuitu: -1.5 }, { tukki: -1, kuitu: 3 }];
    return nimet.map((nimi, i) => {
        let hinnat = {};
        for (const r of rivit) {
            if (r.price === null) continue;
            hinnat = asetaHinta(hinnat, r, Math.max(0, Math.round((r.price + erot[i][r.assortment]) * 2) / 2));
        }
        return { id: `esimerkki-${i}`, nimi, hinnat };
    });
}

const luku = (v, d = 0) => (v === null ? '' : v.toFixed(d).replace('.', ','));

/** Vapaa teksti CSV-soluun: erotin ja lainausmerkit suojataan, eikä taulukko tulkitse sitä kaavaksi. */
export function csvSolu(teksti) {
    let s = String(teksti ?? '').replace(/[\r\n]+/g, ' ');
    if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
    return /[;"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Jaettava vertailu (CSV, puolipiste ja desimaalipilkku). C = tekstit T.csv. */
export function vertailuCsv({ kohde, hinnat, kuviot, rivit, tulokset, nimi, lajinimi, C }) {
    const alueSumma = rivit.some(r => r.price === null) ? null : rivit.reduce((a, r) => a + r.volume * r.price, 0);
    const rivi = (...solut) => solut.join(';');
    return [
        C.otsikko,
        rivi(C.kohde, csvSolu(kohde)),
        rivi(C.alueenHinnat, csvSolu(hinnat)),
        rivi(C.kuviot, csvSolu(kuviot)),
        '',
        rivi(C.era, C.maara, C.alue, ...tulokset.map(t => csvSolu(nimi(t.tarjous)))),
        ...rivit.map(r => rivi(lajinimi(r), luku(r.volume), luku(r.price, 2), ...tulokset.map(t => luku(tarjousHinta(t.tarjous, r), 2)))),
        '',
        rivi(C.summa, luku(rivit.reduce((a, r) => a + r.volume, 0)), luku(alueSumma), ...tulokset.map(t => (t.tyhja ? '' : luku(t.summa)))),
        rivi(C.puuttuu, '', '', ...tulokset.map(t => t.puuttuu)),
        rivi(C.ero, '', '', ...tulokset.map(t => luku(t.ero))),
        '',
        C.loppu
    ].join('\n');
}
