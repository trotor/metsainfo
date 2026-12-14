import { describe, it, expect } from 'vitest';
import { vertaaVersioita, uudempiKaupassa, lueOhitus, ohitusArvo, naytetaanko, MUISTUTUSVALI_MS, PAIVITYS_SAATAVILLA } from '../js/paivitys/logiikka.js';

describe('vertaaVersioita', () => {
    it('vertaa osat lukuina, ei merkkijonoina', () => {
        expect(vertaaVersioita('4.10.0', '4.9.0')).toBe(1);
        expect(vertaaVersioita('4.2.3', '4.2.10')).toBe(-1);
        expect(vertaaVersioita('4.3.0', '4.3.0')).toBe(0);
    });

    it('puuttuva osa on nolla', () => {
        expect(vertaaVersioita('1.0', '1.0.0')).toBe(0);
        expect(vertaaVersioita('4.2', '4.1.9')).toBe(1);
    });

    it('virheellinen versio ei vertaudu', () => {
        expect(vertaaVersioita('4.3.0-beta', '4.2.0')).toBeNull();
        expect(vertaaVersioita(undefined, '4.2.0')).toBeNull();
        expect(vertaaVersioita('', '4.2.0')).toBeNull();
    });
});

describe('uudempiKaupassa', () => {
    it('iOS: App Storen versio asennettua uudempi', () => {
        expect(uudempiKaupassa({ currentVersionName: '4.3.0', availableVersionName: '4.3.1' }, 'ios'))
            .toEqual({ avain: 'ios:4.3.1', versio: '4.3.1' });
    });

    it('iOS: sama tai vanhempi versio kaupassa (kokeilubuild, hyväksyntä kesken)', () => {
        expect(uudempiKaupassa({ currentVersionName: '4.3.0', availableVersionName: '4.3.0' }, 'ios')).toBeNull();
        expect(uudempiKaupassa({ currentVersionName: '4.3.1', availableVersionName: '4.3.0' }, 'ios')).toBeNull();
    });

    it('Android: Play kertoo päivityksen ja suuremman versionCoden', () => {
        expect(uudempiKaupassa({ currentVersionCode: '262', availableVersionCode: '270', updateAvailability: PAIVITYS_SAATAVILLA }, 'android'))
            .toEqual({ avain: 'android:270', versio: null });
    });

    it('Android: ei päivitystä, jos Play ei sitä tarjoa', () => {
        expect(uudempiKaupassa({ currentVersionCode: '262', availableVersionCode: '270', updateAvailability: 1 }, 'android')).toBeNull();
        expect(uudempiKaupassa({ currentVersionCode: '270', availableVersionCode: '270', updateAvailability: PAIVITYS_SAATAVILLA }, 'android')).toBeNull();
        expect(uudempiKaupassa({ currentVersionCode: '262', updateAvailability: PAIVITYS_SAATAVILLA }, 'android')).toBeNull();
    });

    it('epäonnistunut haku tai verkko ei näytä mitään', () => {
        expect(uudempiKaupassa(null, 'ios')).toBeNull();
        expect(uudempiKaupassa({}, 'ios')).toBeNull();
        expect(uudempiKaupassa({ currentVersionName: '4.3.0', availableVersionName: '9.9.9' }, 'web')).toBeNull();
    });
});

describe('ohitus', () => {
    const tarjolla = { avain: 'ios:4.3.1', versio: '4.3.1' };
    const now = 1_800_000_000_000;

    it('näytetään, kun versiota ei ole ohitettu', () => {
        expect(naytetaanko({ tarjolla, ohitus: null, now })).toBe(true);
        expect(naytetaanko({ tarjolla: null, ohitus: null, now })).toBe(false);
    });

    it('Myöhemmin piilottaa saman version viikoksi', () => {
        const ohitus = lueOhitus(ohitusArvo('ios:4.3.1', now));
        expect(naytetaanko({ tarjolla, ohitus, now: now + 1000 })).toBe(false);
        expect(naytetaanko({ tarjolla, ohitus, now: now + MUISTUTUSVALI_MS })).toBe(true);
    });

    it('uudempi versio näytetään heti, vaikka edellinen ohitettiin', () => {
        const ohitus = lueOhitus(ohitusArvo('ios:4.3.1', now));
        expect(naytetaanko({ tarjolla: { avain: 'ios:4.3.2', versio: '4.3.2' }, ohitus, now: now + 1000 })).toBe(true);
    });

    it('rikkinäinen tallennus ei estä ilmoitusta', () => {
        expect(lueOhitus('{')).toBeNull();
        expect(lueOhitus('{"avain":1}')).toBeNull();
        expect(lueOhitus(null)).toBeNull();
    });
});
