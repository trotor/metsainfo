/**
 * Mittaa kartalta (#41): matka, ympärysmitta ja pinta-ala EPSG:3067-pisteistä.
 * TM35FIN on metrinen; mittakaavavirhe on Suomessa enintään noin 0,1 %.
 * Pisteet: [[x, y], …].
 */

import { formatNumber } from '../utils.js';

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Murtoviivan pituus metreinä. */
export function pituus(points) {
    let m = 0;
    for (let i = 1; i < points.length; i++) m += dist(points[i - 1], points[i]);
    return m;
}

/** Suljetun alueen ympärysmitta (vähintään 3 pistettä), muuten 0. */
export function ymparys(points) {
    if (points.length < 3) return 0;
    return pituus(points) + dist(points[points.length - 1], points[0]);
}

/** Suljetun alueen pinta-ala neliömetreinä (shoelace), alle 3 pisteellä 0. */
export function pintaAla(points) {
    if (points.length < 3) return 0;
    let s = 0;
    for (let i = 0; i < points.length; i++) {
        const [x1, y1] = points[i];
        const [x2, y2] = points[(i + 1) % points.length];
        s += x1 * y2 - x2 * y1;
    }
    return Math.abs(s) / 2;
}

function orient(a, b, c) {
    const v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    return v > 0 ? 1 : v < 0 ? -1 : 0;
}

function crosses(a, b, c, d) {
    return orient(a, b, c) * orient(a, b, d) < 0 && orient(c, d, a) * orient(c, d, b) < 0;
}

/** Leikkaako suljettu alue itseään (pinta-ala ei silloin ole luotettava). */
export function leikkaaItseaan(points) {
    const n = points.length;
    if (n < 4) return false;
    for (let i = 0; i < n; i++) {
        const a = points[i], b = points[(i + 1) % n];
        for (let j = i + 2; j < n; j++) {
            if (i === 0 && j === n - 1) continue; // vierekkäiset (sulkeva sivu)
            if (crosses(a, b, points[j], points[(j + 1) % n])) return true;
        }
    }
    return false;
}

/** '850 m' tai '1,24 km'. */
export function muotoileMatka(m, locale = 'fi-FI') {
    if (m < 1000) return `${formatNumber(Math.round(m), 0, locale)} m`;
    return `${formatNumber(m / 1000, 2, locale)} km`;
}

/** Alle 0,1 ha neliömetreinä, muuten hehtaareina. */
export function muotoileAla(m2, locale = 'fi-FI') {
    if (m2 < 1000) return `${formatNumber(Math.round(m2), 0, locale)} m²`;
    const ha = m2 / 10000;
    return `${formatNumber(ha, ha < 10 ? 2 : 1, locale)} ha`;
}
