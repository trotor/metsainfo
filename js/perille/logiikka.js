/**
 * Vie perille (#40): etäisyys ja suunta kohteeseen sekä kuvion sisäpiste.
 * Etäisyys ja suunta lasketaan WGS84:ssä (pallo, R = 6 371 km), jotta suunta
 * on tosipohjoisesta (TM35FIN-ruudukon pohjoinen poikkeaa siitä reunoilla).
 */

import { formatNumber } from '../utils.js';

const R = 6371000;
const rad = (d) => d * Math.PI / 180;
const deg = (r) => r * 180 / Math.PI;

/** Etäisyys metreinä (haversine). a, b: [lon, lat]. */
export function etaisyys(a, b) {
    const [lon1, lat1] = a.map(rad);
    const [lon2, lat2] = b.map(rad);
    const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Isoympyrän alkusuunta a → b asteina tosipohjoisesta myötäpäivään (0–360). */
export function suunta(a, b) {
    const [lon1, lat1] = a.map(rad);
    const [lon2, lat2] = b.map(rad);
    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    return (deg(Math.atan2(y, x)) + 360) % 360;
}

const SUUNNAT = ['p', 'ko', 'i', 'ka', 'e', 'lo', 'l', 'lu'];

/** 8-portainen ilmansuunta: p, ko (koillinen), i, ka (kaakko), e, lo (lounas), l, lu (luode). */
export function ilmansuunta(d) {
    return SUUNNAT[Math.round((((d % 360) + 360) % 360) / 45) % 8];
}

/** Perillä, kun etäisyys on enintään max(10 m, sijainnin tarkkuus). */
export function perilla(m, tarkkuus = 0) {
    return m <= Math.max(10, tarkkuus || 0);
}

/** Nuolen kulma näytöllä: suunta kompassin mukaan, ilman kompassia pohjoisesta. */
export function nuolenKulma(suuntaAsteina, kompassi) {
    return kompassi == null ? suuntaAsteina : (((suuntaAsteina - kompassi) % 360) + 360) % 360;
}

/* ---------- Kuvion sisäpiste ---------- */

function ringArea(ring) {
    let s = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    return s / 2;
}

function inRing([px, py], ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
}

/** Onko piste monikulmion (renkaat: ulkoreuna + reiät) sisällä. */
export function polygonissa(p, rings) {
    return inRing(p, rings[0]) && !rings.slice(1).some(h => inRing(p, h));
}

function centroid(ring) {
    const a = ringArea(ring);
    if (!a) return ring[0];
    let cx = 0, cy = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
        cx += (ring[j][0] + ring[i][0]) * f;
        cy += (ring[j][1] + ring[i][1]) * f;
    }
    return [cx / (6 * a), cy / (6 * a)];
}

/** Vaakasuoran y-tason ja renkaiden leikkauskohtien x-arvot järjestyksessä. */
function scanline(rings, y) {
    const xs = [];
    for (const ring of rings) {
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i];
            const [xj, yj] = ring[j];
            if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi));
        }
    }
    return xs.sort((a, b) => a - b);
}

/**
 * Piste, joka on varmasti kuvion sisällä: keskipiste, jos se on sisällä,
 * muuten keskipisteen y-tason pisimmän sisäosan keskikohta. Moniosaisesta
 * kuviosta suurin osa. geometry: Polygon tai MultiPolygon (EPSG:3067).
 */
export function sisapiste(geometry) {
    if (!geometry) return null;
    const polys = geometry.type === 'Polygon' ? [geometry.coordinates]
        : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
    if (!polys.length) return null;
    const rings = polys.reduce((best, p) => (Math.abs(ringArea(p[0])) > Math.abs(ringArea(best[0])) ? p : best));
    const c = centroid(rings[0]);
    if (polygonissa(c, rings)) return c;
    // Keskipisteen taso; jos se osuu tarkalleen kärkeen, siirretään hieman
    let y = c[1];
    if (rings.some(r => r.some(v => v[1] === y))) y += 1e-6;
    const xs = scanline(rings, y);
    let best = null;
    for (let i = 0; i + 1 < xs.length; i += 2) {
        const len = xs[i + 1] - xs[i];
        if (!best || len > best.len) best = { len, x: (xs[i] + xs[i + 1]) / 2 };
    }
    return best ? [best.x, y] : rings[0][0];
}

/** '340 m' tai '1,2 km'. */
export function muotoileMatka(m, locale = 'fi-FI') {
    if (m < 1000) return `${formatNumber(Math.round(m), 0, locale)} m`;
    return `${formatNumber(m / 1000, m < 10000 ? 1 : 0, locale)} km`;
}
