import { describe, it, expect } from 'vitest';
import { pituus, ymparys, pintaAla, leikkaaItseaan, muotoileMatka, muotoileAla } from '../js/mittaus/logiikka.js';

const nelio = [[0, 0], [100, 0], [100, 100], [0, 100]];

describe('mittaus', () => {
    it('neliön matka, ympärys ja pinta-ala', () => {
        expect(pituus(nelio)).toBe(300);
        expect(ymparys(nelio)).toBe(400);
        expect(pintaAla(nelio)).toBe(10000);
    });
    it('kolmio ja kiertosuunta', () => {
        const k = [[500000, 6800000], [500300, 6800000], [500000, 6800400]];
        expect(pintaAla(k)).toBe(60000);
        expect(pintaAla([...k].reverse())).toBe(60000);
        expect(ymparys(k)).toBe(1200);
    });
    it('alle kolme pistettä: ei aluetta', () => {
        expect(pintaAla([])).toBe(0);
        expect(pintaAla([[0, 0]])).toBe(0);
        expect(pintaAla([[0, 0], [10, 0]])).toBe(0);
        expect(ymparys([[0, 0], [10, 0]])).toBe(0);
        expect(pituus([[0, 0], [3, 4]])).toBe(5);
        expect(pituus([])).toBe(0);
    });
    it('itseään leikkaava alue tunnistetaan', () => {
        expect(leikkaaItseaan([[0, 0], [100, 100], [100, 0], [0, 100]])).toBe(true);
        expect(leikkaaItseaan(nelio)).toBe(false);
        expect(leikkaaItseaan([[0, 0], [100, 0], [50, 50]])).toBe(false);
        expect(leikkaaItseaan([[0, 0], [100, 0], [100, 100], [50, 20], [0, 100]])).toBe(false); // kovera
    });
    it('muotoilu', () => {
        expect(muotoileMatka(850.4)).toBe('850 m');
        expect(muotoileMatka(1240)).toBe('1,24 km');
        expect(muotoileAla(850)).toBe('850 m²');
        expect(muotoileAla(34000)).toBe('3,40 ha');
        expect(muotoileAla(1234567)).toBe('123,5 ha');
    });
});
