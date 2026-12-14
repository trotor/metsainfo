import { describe, it, expect, beforeEach } from 'vitest';
import { computeSnapHeights, computeTabletHeights, resolveRelease, nextSnapOnTap, createSheet, sheetHeightForFit } from '../js/ui/sheet.js';

const TABLET_MARK = 'min-width: 700px';

const H = computeSnapHeights(844, 64, 34);

describe('sheetin laskenta', () => {
    it('laskee pysäytyskohdat', () => {
        expect(H).toEqual({ peek: 174, half: 422, full: 780 });
    });

    it('peek kasvaa sijaintirivin verran', () => {
        expect(computeSnapHeights(844, 64, 34, 48).peek).toBe(222);
    });

    it('createSheet.setPeekExtra kasvattaa peek-korkeutta', () => {
        document.body.innerHTML = '<div id="search-control"></div><div id="info-panel"></div>';
        document.getElementById('search-control').getBoundingClientRect = () => ({ bottom: 64 });
        const win = { innerHeight: 844, matchMedia: (q) => ({ matches: !q.includes(TABLET_MARK), addEventListener() {}, removeEventListener() {} }) };
        const panel = document.getElementById('info-panel');
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 34 });
        sheet.setSnap('peek');
        sheet.setPeekExtra(48);
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('222px');
        sheet.setPeekExtra(0);
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('174px');
    });

    it('pitää korkeudet nousevina matalassa näkymässä', () => {
        const h = computeSnapHeights(300, 64, 21);
        expect(h.half).toBeGreaterThanOrEqual(h.peek);
        expect(h.full).toBeGreaterThanOrEqual(h.half);
    });

    it('alle 6 px:n liike on napautus', () => {
        expect(resolveRelease(174, 5, 0, H)).toBe('tap');
        expect(resolveRelease(174, -5, 0, H)).toBe('tap');
    });

    it('hidas veto päätyy lähimpään kohtaan', () => {
        expect(resolveRelease(174, -230, 0, H)).toBe('half');
    });

    it('nopea pyyhkäisy ylös ohittaa lähimmän', () => {
        expect(resolveRelease(174, -120, -2.5, H)).toBe('full');
    });

    it('nopea pyyhkäisy alas palaa peekiin', () => {
        expect(resolveRelease(780, 150, 3, H)).toBe('peek');
    });

    it('kartan sovitus ei käytä full-korkeutta', () => {
        expect(sheetHeightForFit(H, 'full', false)).toBe(422);
        expect(sheetHeightForFit(H, 'half', false)).toBe(422);
        expect(sheetHeightForFit(H, 'peek', false)).toBe(174);
    });

    it('uusi valinta ja piilotettu paneeli sovittavat peek-korkeudella', () => {
        expect(sheetHeightForFit(H, 'full', false, true)).toBe(174);
        expect(sheetHeightForFit(H, 'full', true)).toBe(174);
    });

    it('napautussykli', () => {
        expect(['peek', 'half', 'full'].map(nextSnapOnTap)).toEqual(['half', 'full', 'peek']);
    });
});

describe('createSheet', () => {
    let mobile;
    let tablet;
    let panel;
    const win = {
        innerHeight: 844,
        matchMedia: (q) => ({ matches: q.includes(TABLET_MARK) ? tablet : mobile, addEventListener() {}, removeEventListener() {} })
    };

    beforeEach(() => {
        mobile = true;
        tablet = false;
        win.innerHeight = 844;
        document.documentElement.removeAttribute('style');
        document.documentElement.classList.remove('sheet-full');
        document.body.innerHTML = '<div id="search-control"></div><div id="info-panel"></div>';
        document.getElementById('search-control').getBoundingClientRect = () => ({ bottom: 64 });
        panel = document.getElementById('info-panel');
    });

    it('createSheet asettaa korkeuden mobiilissa', () => {
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 34 });
        sheet.setSnap('half');
        expect(panel.dataset.snap).toBe('half');
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('422px');
        expect(document.documentElement.style.getPropertyValue('--sheet-offset')).toBe('422px');
    });

    it('puhelimessa täysi paneeli piilottaa karttakontrollit (attribuutio ei vilku haun alla)', () => {
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 34 });
        sheet.setSnap('full');
        expect(document.documentElement.classList.contains('sheet-full')).toBe(true);
        sheet.setSnap('half');
        expect(document.documentElement.classList.contains('sheet-full')).toBe(false);
        sheet.setSnap('full');
        mobile = false;
        sheet.recompute();
        expect(document.documentElement.classList.contains('sheet-full')).toBe(false);
    });

    it('tabletissa täysi paneeli ei piilota karttakontrolleja', () => {
        tablet = true;
        win.innerHeight = 1180;
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 20 });
        sheet.setSnap('full');
        expect(document.documentElement.classList.contains('sheet-full')).toBe(false);
    });

    it('createSheet removes inline sizing on desktop', () => {
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 34 });
        sheet.setSnap('full');
        mobile = false;
        sheet.recompute();
        expect(panel.dataset.snap).toBeUndefined();
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('');
        expect(document.documentElement.style.getPropertyValue('--sheet-offset')).toBe('');
    });

    it('tabletissa paneeli on auki koko korkeudelta eikä varaa alareunaa', () => {
        tablet = true;
        win.innerHeight = 1180;
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 20 });
        sheet.setSnap('half');
        expect(sheet.getSnap()).toBe('full');
        expect(panel.dataset.snap).toBe('full');
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('1080px');
        expect(document.documentElement.style.getPropertyValue('--sheet-offset')).toBe('0px');
        expect(document.documentElement.style.getPropertyValue('--sheet-top')).toBe('72px');
    });

    it('tabletissa pienennetty paneeli on kurkistusrivin korkuinen', () => {
        tablet = true;
        win.innerHeight = 1180;
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 20 });
        sheet.setSnap('peek');
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('96px');
        sheet.setPeekExtra(48);
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('144px');
        expect(sheet.collapsedBottom()).toBe(72 + 144);
    });

    it('tabletista mobiiliin: --sheet-top poistuu', () => {
        tablet = true;
        const sheet = createSheet(panel, { win, doc: document, safeBottom: () => 0 });
        sheet.setSnap('full');
        tablet = false;
        sheet.recompute();
        expect(document.documentElement.style.getPropertyValue('--sheet-top')).toBe('');
        expect(panel.style.getPropertyValue('--sheet-height')).toBe('780px');
    });
});

describe('computeTabletHeights', () => {
    it('auki = näkymä paneelin yläreunasta alas, pienennetty = kurkistusrivi', () => {
        expect(computeTabletHeights(1180, 72, 20)).toEqual({ peek: 96, half: 1080, full: 1080 });
        expect(computeTabletHeights(820, 72, 0, 48)).toEqual({ peek: 144, half: 740, full: 740 });
    });

    it('mitattu kurkistusrivi korvaa oletuksen', () => {
        expect(computeTabletHeights(820, 72, 0, 0, 106).peek).toBe(106);
        expect(computeTabletHeights(820, 72, 0, 0, 0).peek).toBe(96);
    });

    it('matalassa näkymässä auki ei ole pienempi kuin pienennetty', () => {
        const h = computeTabletHeights(150, 72, 0);
        expect(h.full).toBeGreaterThanOrEqual(h.peek);
    });
});
