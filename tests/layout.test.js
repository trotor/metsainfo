import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { MOBILE_QUERY, TABLET_QUERY, MOBILE_WIDE_QUERY, WIDE_QUERY, BOOK_QUERY, isMobileLayout, isTabletLayout, isWideLayout, coveredBySide, onLayoutChange, fitPadding, panIntoView, visibleCenterOffset, tabletCenterOffset, topInset, revealOnResize, revealTarget } from '../js/ui/layout.js';

const fakeWin = (matches) => ({
    matchMedia: (q) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} })
});

describe('layout', () => {
    it('MOBILE_QUERY kattaa kapeat näytöt ja kaikki kosketusnäytöt', () => {
        expect(MOBILE_QUERY).toBe('(max-width: 768px), (pointer: coarse)');
    });

    it('TABLET_QUERY: kosketus, vähintään 700 px leveä ja yli 500 px korkea', () => {
        // Toinen ehto: Androidin näppäimistö kutistaa näkymää, joten leveä tabletti pysyy tablettina
        expect(TABLET_QUERY).toBe('(pointer: coarse) and (min-width: 700px) and (min-height: 501px), (pointer: coarse) and (min-width: 1024px)');
    });

    it('isTabletLayout käyttää TABLET_QUERYä', () => {
        const win = { matchMedia: (q) => ({ matches: q === TABLET_QUERY }) };
        expect(isTabletLayout(win)).toBe(true);
        expect(isTabletLayout({})).toBe(false);
    });

    it('CSS-kopiot käyttävät samoja kyselyitä', () => {
        for (const file of ['style.css', 'js/ui/tyokalut.css', 'js/valinta/valinta.css', 'js/saavutettavuus/saavutettavuus.css', 'js/arvovari/arvovari.css', 'js/ui/kortti.css', 'js/esittely/esittely.css']) {
            const css = readFileSync(file, 'utf8');
            const queries = [...css.matchAll(/@media ([^{]*pointer: coarse[^{]*)\{/g)].map(m => m[1].trim());
            expect(queries.length, file).toBeGreaterThan(0);
            for (const q of queries) expect([MOBILE_QUERY, TABLET_QUERY, MOBILE_WIDE_QUERY, WIDE_QUERY, BOOK_QUERY], `${file}: ${q}`).toContain(q);
        }
        expect(readFileSync('style.css', 'utf8')).toContain(`@media ${TABLET_QUERY} {`);
    });

    it('MOBILE_WIDE_QUERY: leveä kosketusnäyttö alle tablettirajan', () => {
        expect(MOBILE_WIDE_QUERY).toBe('(pointer: coarse) and (min-width: 600px) and (max-width: 699px) and (min-height: 501px)');
    });

    it('onLayoutChange kuuntelee molempia kyselyitä', () => {
        const listeners = [];
        const win = {
            matchMedia: (q) => ({
                matches: q === MOBILE_QUERY,
                addEventListener: (_, fn) => listeners.push(fn),
                removeEventListener() {}
            })
        };
        const calls = [];
        onLayoutChange((mobile, tablet) => calls.push([mobile, tablet]), win);
        expect(listeners).toHaveLength(3); // mobiili, tabletti, leveä
        listeners[1]();
        expect(calls).toEqual([[true, false]]);
    });

    it('fitPadding tabletissa: auki paneeli vasemmalla', () => {
        expect(fitPadding({ mobile: true, tablet: true, open: true, panelRight: 428, topInset: 64 }))
            .toEqual({ paddingTopLeft: [444, 80], paddingBottomRight: [16, 16] });
    });

    it('fitPadding tabletissa: pienennetty paneeli yläreunassa', () => {
        expect(fitPadding({ mobile: true, tablet: true, open: false, collapsedBottom: 190, topInset: 64 }))
            .toEqual({ paddingTopLeft: [16, 206], paddingBottomRight: [16, 16] });
    });

    it('fitPadding tabletissa ilman paneelia', () => {
        expect(fitPadding({ mobile: true, tablet: true, topInset: 64 }))
            .toEqual({ paddingTopLeft: [16, 80], paddingBottomRight: [16, 16] });
    });

    it('tabletCenterOffset siirtää keskipistettä paneelin verran', () => {
        expect(tabletCenterOffset(428, 64)).toEqual([-214, -32]);
        expect(tabletCenterOffset(0, 64)).toEqual([0, -32]);
    });

    it('isMobileLayout käyttää matchMediaa', () => {
        expect(isMobileLayout(fakeWin(true))).toBe(true);
        expect(isMobileLayout(fakeWin(false))).toBe(false);
    });

    it('isMobileLayout on false ilman matchMediaa', () => {
        expect(isMobileLayout({})).toBe(false);
    });

    it('fitPadding työpöydällä säilyttää 50 px', () => {
        expect(fitPadding({ mobile: false, sheetHeight: 300, topInset: 60 })).toEqual({ padding: [50, 50] });
    });

    it('fitPadding mobiilissa varaa sheetin ja hakupalkin', () => {
        expect(fitPadding({ mobile: true, sheetHeight: 174, topInset: 64 }))
            .toEqual({ paddingTopLeft: [16, 80], paddingBottomRight: [16, 190] });
    });

    it('visibleCenterOffset siirtää keskipistettä alaspäin', () => {
        expect(visibleCenterOffset(422, 64)).toEqual([0, 179]);
    });

    it('topInset on 0 ilman hakukontrollia', () => {
        document.body.innerHTML = '';
        expect(topInset(document)).toBe(0);
    });

    it('panIntoView: siirtää peitossa olevan kohteen näkyviin zoomaamatta', () => {
        const pad = { paddingTopLeft: [444, 80], paddingBottomRight: [16, 16] };
        const size = { x: 1180, y: 820 };
        // Mahtuu: ei siirtoa
        expect(panIntoView({ left: 500, top: 100, right: 900, bottom: 500 }, size, pad)).toEqual([0, 0]);
        // Paneelin alla vasemmalla: sisältö oikealle (panBy negatiivinen x)
        expect(panIntoView({ left: 100, top: 100, right: 400, bottom: 500 }, size, pad)).toEqual([-344, 0]);
        // Liian suuri: keskitetään näkyvään alueeseen
        expect(panIntoView({ left: 0, top: 0, right: 2000, bottom: 400 }, size, pad)).toEqual([196, -80]);
    });

    describe('näkymän korjaus asettelun vaihtuessa (#48)', () => {
        it('revealOnResize: tabletissa aina', () => {
            expect(revealOnResize({ mobile: true, tablet: true, prevWidth: 951, width: 951 })).toBe(true);
        });

        it('revealOnResize: mobiilissa, kun leveys muuttuu (Duon avaus tai sulku pystyssä, kierto)', () => {
            expect(revealOnResize({ mobile: true, tablet: false, prevWidth: 466, width: 669 })).toBe(true);
            expect(revealOnResize({ mobile: true, tablet: false, prevWidth: 669, width: 466 })).toBe(true);
        });

        it('revealOnResize: mobiilissa ei, kun vain korkeus muuttuu (näppäimistö)', () => {
            expect(revealOnResize({ mobile: true, tablet: false, prevWidth: 466, width: 466 })).toBe(false);
        });

        it('revealOnResize: työpöydällä ei koskaan', () => {
            expect(revealOnResize({ mobile: false, tablet: false, prevWidth: 1200, width: 900 })).toBe(false);
        });

        const layer = (valid) => ({ getBounds: () => ({ isValid: () => valid }) });

        it('revealTarget: korostettu kuvio ennen kiinteistöä', () => {
            const stand = layer(true);
            const parcel = layer(true);
            expect(revealTarget(stand, parcel)).toBe(stand);
        });

        it('revealTarget: kiinteistö, kun kuviota ei ole korostettu', () => {
            const parcel = layer(true);
            expect(revealTarget(layer(false), parcel)).toBe(parcel);
            expect(revealTarget(null, parcel)).toBe(parcel);
        });

        it('revealTarget: null, kun kumpaakaan ei ole', () => {
            expect(revealTarget(null, null)).toBe(null);
            expect(revealTarget(layer(false), layer(false))).toBe(null);
        });
    });
});

describe('leveä asettelu (#47)', () => {
    // Pieni mediakyselyn tulkki: pilkku = tai, and = ja
    const osuu = (q, w, h) => q.split(',').some(osa => [...osa.matchAll(/\(([a-z-]+): ([a-z0-9]+)\)/g)].every(([, k, v]) => ({
        pointer: v === 'coarse',
        'min-width': w >= parseInt(v), 'max-width': w <= parseInt(v),
        'min-height': h >= parseInt(v), 'max-height': h <= parseInt(v)
    })[k]));

    it.each([
        ['iPad mini vaaka', 1133, 744, true, false],
        ['iPad Air vaaka', 1180, 820, true, false],
        ['iPad Pro 13 vaaka', 1376, 1032, true, false],
        ['Android-tabletti, näppäimistö auki', 1280, 400, true, false],
        ['iPad Pro 13 pysty', 1032, 1376, false, false],
        ['iPad Air pysty', 820, 1180, false, false],
        ['Duo avattu vaaka', 951, 669, false, true],
        ['Duo avattu pysty', 669, 951, false, false],
        ['pieni tabletti vaaka', 1024, 600, false, false],
        ['iso puhelin vaaka', 956, 440, false, false]
    ])('%s', (_, w, h, levea, kirja) => {
        expect(osuu(WIDE_QUERY, w, h)).toBe(levea);
        expect(osuu(BOOK_QUERY, w, h)).toBe(kirja);
        // Molemmat ovat aina osa tablettiasettelua
        if (levea || kirja) expect(osuu(TABLET_QUERY, w, h)).toBe(true);
    });

    it('isWideLayout käyttää WIDE_QUERYä', () => {
        expect(isWideLayout({ matchMedia: (q) => ({ matches: q === WIDE_QUERY }) })).toBe(true);
        expect(isWideLayout({})).toBe(false);
    });

    it('coveredBySide: vain näkyvissä ollut ja alle jäänyt kohde siirretään', () => {
        const size = { x: 1180, y: 820 };
        const box = { left: 500, right: 700, top: 300, bottom: 500 };
        expect(coveredBySide(box, size, 368, 720)).toBe(true);
        expect(coveredBySide(box, size, 720, 368)).toBe(false); // palsta sulkeutui
        expect(coveredBySide({ ...box, left: 800, right: 900 }, size, 368, 720)).toBe(false); // ei peitossa
        expect(coveredBySide({ ...box, left: 1300, right: 1500 }, size, 368, 720)).toBe(false); // vieritetty pois
        expect(coveredBySide({ ...box, top: -500, bottom: -300 }, size, 368, 720)).toBe(false);
    });
});
