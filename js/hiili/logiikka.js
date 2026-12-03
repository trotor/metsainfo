/**
 * Hiili (#43): puuston hiilivarasto ja vuotuinen hiilen sidonta
 * hiilidioksidina (t CO₂) kuvion tilavuudesta, kasvusta ja puulajiosuuksista.
 * Kuvaus ja lähteet: docs/hiililaskenta.md.
 *
 *   CO₂ (t) = runkotilavuus (m³) × kerroin (t kuivaa biomassaa / m³) × 0,5 × 44/12
 *
 * Kertoimet lasketaan alla olevista lähdeluvuista, jotta ne voi tarkistaa.
 */

/**
 * Varasto: VMI13 (2019–2023), koko maa, metsä- ja kitumaa.
 * Luonnonvarakeskus, tilastotietokanta (Metsävarat, päättynyt tilasto, päivitetty 13.11.2025):
 *  - 1.29 Puuston biomassa metsä- ja kitumaalla (milj. t), "Puuston biomassa yhteensä"
 *    (runko, oksat ja lehvästö, kannot ja juuret)
 *  - 1.16 Puuston tilavuus metsä- ja kitumaalla (milj. m³)
 * Haettu 3.12.2026.
 */
export const VMI13 = {
    manty: { biomassa: 806, tilavuus: 1283 },
    kuusi: { biomassa: 565, tilavuus: 763 },
    // Koivu + muut lehtipuut
    lehti: { biomassa: 345 + 70, tilavuus: 422 + 85 },
    // Koko puusto: kuviolle, jolta puulajitieto puuttuu
    kaikki: { biomassa: 1786, tilavuus: 2552 }
};

/**
 * Sidonta: kasvun biomassan muunto- ja laajennuskertoimet (BCEF_G, VMI12),
 * Suomen kasvihuonekaasuinventaario, National Inventory Document 2024
 * (Greenhouse gas emissions in Finland 1990 to 2022, submission to the EU
 * 15.3.2024), taulukko 6.4-6: tilavuuskasvu (milj. m³/v) ja biomassan kasvu
 * (Tg/v) alueittain (etelä, pohjoinen) ja maaperittäin (kivennäis, turve).
 * Maanpäällinen ja maanalainen biomassa.
 */
export const BCEF_G_TAULUKKO = [
    // [alue, maa, laji, tilavuuskasvu milj. m³/v, biomassan kasvu Tg/v]
    ['etela', 'kivennais', 'manty', 20.604, 11.878],
    ['etela', 'kivennais', 'kuusi', 23.785, 16.734],
    ['etela', 'kivennais', 'lehti', 13.742, 10.471],
    ['etela', 'turve', 'manty', 6.118, 3.487],
    ['etela', 'turve', 'kuusi', 5.808, 4.231],
    ['etela', 'turve', 'lehti', 3.764, 2.885],
    ['pohjoinen', 'kivennais', 'manty', 13.529, 8.172],
    ['pohjoinen', 'kivennais', 'kuusi', 3.824, 3.444],
    ['pohjoinen', 'kivennais', 'lehti', 3.279, 2.732],
    ['pohjoinen', 'turve', 'manty', 4.583, 2.734],
    ['pohjoinen', 'turve', 'kuusi', 2.095, 1.716],
    ['pohjoinen', 'turve', 'lehti', 2.278, 1.872]
];

/** Hiilen osuus kuivasta biomassasta (inventaarion oletus) ja C → CO₂. */
export const HIILIPITOISUUS = 0.5;
export const CO2_PER_C = 44 / 12;

const LAJIT = ['manty', 'kuusi', 'lehti'];

function kasvuKertoimet() {
    const out = {};
    for (const laji of [...LAJIT, 'kaikki']) {
        const rows = BCEF_G_TAULUKKO.filter(r => laji === 'kaikki' || r[2] === laji);
        const iv = rows.reduce((s, r) => s + r[3], 0);
        const ib = rows.reduce((s, r) => s + r[4], 0);
        out[laji] = ib / iv; // koko maan kertoimet tilavuuskasvulla painotettuina
    }
    return out;
}

/** t kuivaa biomassaa runkokuutiota kohden. */
export const KERTOIMET = {
    varasto: Object.fromEntries([...LAJIT, 'kaikki'].map(l => [l, VMI13[l].biomassa / VMI13[l].tilavuus])),
    kasvu: kasvuKertoimet()
};

/**
 * Puulajiosuudet (summa 1). Ilman osuuksia pääpuulajin mukaan kuten
 * yhteenvedossa (statistics.js); ilman kumpaakaan kaikki nollia.
 */
export function lajiosuudet(p = {}) {
    const manty = Number(p.PROPORTIONPINE) || 0;
    const kuusi = Number(p.PROPORTIONSPRUCE) || 0;
    const lehti = Number(p.PROPORTIONOTHER) || 0;
    const sum = manty + kuusi + lehti;
    if (sum > 0) return { manty: manty / sum, kuusi: kuusi / sum, lehti: lehti / sum };
    const main = Number(p.MAINTREESPECIES);
    if (!main) return { manty: 0, kuusi: 0, lehti: 0 };
    if (main === 1) return { manty: 1, kuusi: 0, lehti: 0 };
    if (main === 2) return { manty: 0, kuusi: 1, lehti: 0 };
    return { manty: 0, kuusi: 0, lehti: 1 };
}

/** Osuuksilla painotettu kerroin; ilman lajitietoa koko puuston kerroin. */
function painotettu(kertoimet, osuudet) {
    const sum = LAJIT.reduce((s, l) => s + osuudet[l], 0);
    if (!sum) return kertoimet.kaikki;
    return LAJIT.reduce((s, l) => s + kertoimet[l] * osuudet[l], 0);
}

const toCo2 = (biomassa) => biomassa * HIILIPITOISUUS * CO2_PER_C;

/** Kuvion hiili: { varasto: t CO₂, sidonta: t CO₂/v }. */
export function kuvionHiili(p = {}) {
    const ala = Number(p.AREA) || 0;
    const osuudet = lajiosuudet(p);
    const tilavuus = (Number(p.VOLUME) || 0) * ala;
    const kasvu = (Number(p.VOLUMEGROWTH) || 0) * ala;
    return {
        varasto: toCo2(tilavuus * painotettu(KERTOIMET.varasto, osuudet)),
        sidonta: toCo2(kasvu * painotettu(KERTOIMET.kasvu, osuudet))
    };
}

/** Kiinteistön tai valinnan kuviot yhteensä: { varasto, sidonta, ala }. */
export function yhteensa(features = []) {
    return features.reduce((s, f) => {
        const h = kuvionHiili(f.properties || {});
        s.varasto += h.varasto;
        s.sidonta += h.sidonta;
        s.ala += Number(f.properties?.AREA) || 0;
        return s;
    }, { varasto: 0, sidonta: 0, ala: 0 });
}
