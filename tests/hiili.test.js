import { describe, it, expect } from 'vitest';
import { KERTOIMET, lajiosuudet, kuvionHiili, yhteensa } from '../js/hiili/logiikka.js';

describe('hiili', () => {
    it('varaston kertoimet VMI13:sta (t biomassaa / m³)', () => {
        expect(KERTOIMET.varasto.manty).toBeCloseTo(0.628, 3);
        expect(KERTOIMET.varasto.kuusi).toBeCloseTo(0.740, 3);
        expect(KERTOIMET.varasto.lehti).toBeCloseTo(0.819, 3);
    });
    it('kasvun kertoimet inventaarion taulukosta 6.4-6', () => {
        expect(KERTOIMET.kasvu.manty).toBeCloseTo(0.586, 3);
        expect(KERTOIMET.kasvu.kuusi).toBeCloseTo(0.736, 3);
        expect(KERTOIMET.kasvu.lehti).toBeCloseTo(0.779, 3);
    });
    it('mäntykuvio 100 m³/ha × 2 ha', () => {
        const h = kuvionHiili({ AREA: 2, VOLUME: 100, VOLUMEGROWTH: 5, PROPORTIONPINE: 1 });
        expect(h.varasto).toBeCloseTo(200 * (806 / 1283) * 0.5 * 44 / 12, 6);
        expect(h.varasto).toBeCloseTo(230.3, 1);
        expect(h.sidonta).toBeCloseTo(10 * KERTOIMET.kasvu.manty * 0.5 * 44 / 12, 6);
    });
    it('sekametsä painotetaan osuuksilla', () => {
        const h = kuvionHiili({ AREA: 1, VOLUME: 100, PROPORTIONPINE: 0.5, PROPORTIONSPRUCE: 0.5 });
        const odotus = 100 * (KERTOIMET.varasto.manty + KERTOIMET.varasto.kuusi) / 2 * 0.5 * 44 / 12;
        expect(h.varasto).toBeCloseTo(odotus, 6);
    });
    it('ilman osuuksia pääpuulajin mukaan, ilman tietoja nolla', () => {
        expect(lajiosuudet({ MAINTREESPECIES: 2 })).toEqual({ manty: 0, kuusi: 1, lehti: 0 });
        expect(lajiosuudet({ MAINTREESPECIES: 4 })).toEqual({ manty: 0, kuusi: 0, lehti: 1 });
        expect(lajiosuudet({})).toEqual({ manty: 0, kuusi: 0, lehti: 0 });
        const tyhja = kuvionHiili({ AREA: 3 });
        expect(tyhja).toEqual({ varasto: 0, sidonta: 0 });
        // Ei lajitietoa: koko puuston kerroin (VMI13 1786 / 2552)
        expect(KERTOIMET.varasto.kaikki).toBeCloseTo(0.700, 3);
        expect(KERTOIMET.kasvu.kaikki).toBeCloseTo(0.680, 3);
        expect(kuvionHiili({ AREA: 1, VOLUME: 50 }).varasto).toBeCloseTo(50 * 1786 / 2552 * 0.5 * 44 / 12, 6);
    });
    it('yhteensä kuvioista', () => {
        const f = (p) => ({ properties: p });
        const t = yhteensa([f({ AREA: 2, VOLUME: 100, PROPORTIONPINE: 1 }), f({ AREA: 1, VOLUME: 0, MAINTREESPECIES: 1 }), {}]);
        expect(t.ala).toBe(3);
        expect(t.varasto).toBeCloseTo(230.3, 1);
        expect(Number.isNaN(t.sidonta)).toBe(false);
    });
});
