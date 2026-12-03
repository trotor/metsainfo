import { describe, it, expect } from 'vitest';
import { etaisyys, suunta, ilmansuunta, perilla, nuolenKulma, sisapiste, polygonissa, muotoileMatka } from '../js/perille/logiikka.js';

describe('Vie perille', () => {
    it('etäisyys Helsingistä Tampereelle noin 160 km', () => {
        const d = etaisyys([24.9384, 60.1699], [23.7610, 61.4978]);
        expect(d / 1000).toBeGreaterThan(158);
        expect(d / 1000).toBeLessThan(162);
        expect(etaisyys([25, 62], [25, 62])).toBe(0);
    });
    it('suunta tosipohjoisesta', () => {
        expect(suunta([25, 62], [25, 62.01])).toBeCloseTo(0, 1);
        expect(suunta([25, 62], [25.01, 62])).toBeCloseTo(90, 0);
        expect(suunta([25, 62], [25, 61.99])).toBeCloseTo(180, 1);
        expect(suunta([25, 62], [24.99, 62])).toBeCloseTo(270, 0);
    });
    it('ilmansuunnat', () => {
        expect(ilmansuunta(0)).toBe('p');
        expect(ilmansuunta(350)).toBe('p');
        expect(ilmansuunta(47)).toBe('ko');
        expect(ilmansuunta(90)).toBe('i');
        expect(ilmansuunta(135)).toBe('ka');
        expect(ilmansuunta(200)).toBe('e');
        expect(ilmansuunta(225)).toBe('lo');
        expect(ilmansuunta(268)).toBe('l');
        expect(ilmansuunta(315)).toBe('lu');
        expect(ilmansuunta(-10)).toBe('p');
    });
    it('perillä tarkkuuden tai 10 m sisällä', () => {
        expect(perilla(9)).toBe(true);
        expect(perilla(11)).toBe(false);
        expect(perilla(20, 25)).toBe(true);
        expect(perilla(30, 25)).toBe(false);
    });
    it('nuolen kulma kompassin mukaan', () => {
        expect(nuolenKulma(90, null)).toBe(90);
        expect(nuolenKulma(90, 90)).toBe(0);
        expect(nuolenKulma(10, 350)).toBe(20);
        expect(nuolenKulma(350, 10)).toBe(340);
    });
    it('kuvion sisäpiste: kupera kuvio → keskipiste', () => {
        const g = { type: 'Polygon', coordinates: [[[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]]] };
        expect(sisapiste(g)).toEqual([50, 50]);
    });
    it('kuvion sisäpiste: U-muotoinen kuvio → sisällä', () => {
        const ring = [[0, 0], [300, 0], [300, 300], [200, 300], [200, 100], [100, 100], [100, 300], [0, 300], [0, 0]];
        const p = sisapiste({ type: 'Polygon', coordinates: [ring] });
        expect(polygonissa(p, [ring])).toBe(true);
    });
    it('kuvion sisäpiste: reikä keskellä → ei reiässä', () => {
        const outer = [[0, 0], [100, 0], [100, 100], [0, 100], [0, 0]];
        const hole = [[30, 30], [70, 30], [70, 70], [30, 70], [30, 30]];
        const p = sisapiste({ type: 'Polygon', coordinates: [outer, hole] });
        expect(polygonissa(p, [outer, hole])).toBe(true);
    });
    it('kuvion sisäpiste: moniosaisesta suurin osa', () => {
        const pieni = [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]];
        const iso = [[[1000, 1000], [1200, 1000], [1200, 1200], [1000, 1200], [1000, 1000]]];
        expect(sisapiste({ type: 'MultiPolygon', coordinates: [pieni, iso] })).toEqual([1100, 1100]);
        expect(sisapiste(null)).toBe(null);
    });
    it('matkan muotoilu', () => {
        expect(muotoileMatka(340.4)).toBe('340 m');
        expect(muotoileMatka(1240)).toBe('1,2 km');
        expect(muotoileMatka(15400)).toBe('15 km');
    });
});
