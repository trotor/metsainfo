/**
 * Päivitysilmoitus (iOS- ja Android-sovellus): kun kaupassa on asennettua
 * uudempi versio, kartan yläreunaan tulee pieni kortti, jonka Päivitä-nappi
 * avaa kauppasivun. Myöhemmin piilottaa saman version viikoksi.
 *
 * Tarkistus käynnistyksessä ja sovelluksen palatessa etualalle (enintään
 * kuuden tunnin välein). Ei verkkoversiossa (aina uusin) eikä kuvaustilassa
 * (kauppakuvat). Ei esittelyn päälle: odottaa, kunnes esittely on suljettu.
 * Maksuton (js/features.js).
 */

import './paivitys.css';
import { isNative, platformName } from '../platform/index.js';
import { onAppResume } from '../platform/back-button.js';
import { haeKaupanVersio, avaaKauppa } from '../platform/paivitys.js';
import { KUVAUSTILA } from '../demo/kuvaustila.js';
import { T } from './teksti.js';
import { PAIVITYS_KEY, uudempiKaupassa, lueOhitus, ohitusArvo, naytetaanko } from './logiikka.js';

const VIIVE_MS = 4000;
const TARKISTUSVALI_MS = 6 * 60 * 60 * 1000;

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
let kortti = null;
let edellinen = 0;
let kaynnissa = false;

/**
 * Kehityspalvelimella ?paivitystesti=9.9.9 näyttää ilmoituksen ilman kauppaa
 * (myös selaimessa ja kuvaustilassa, savutestit). Vite karsii haaran
 * tuotantobuildista.
 */
const TESTI = import.meta.env?.DEV
    ? new URLSearchParams(globalThis.location?.search ?? '').get('paivitystesti')
    : null;

const esittelyAuki = () => !!document.querySelector('.es-blocker, .es-kortti');

function sulje() {
    kortti?.remove();
    kortti = null;
}

function nayta(tarjolla) {
    if (kortti) return;
    kortti = document.createElement('div');
    kortti.className = 'paivitys-kortti';
    kortti.setAttribute('role', 'status');
    const otsikko = document.createElement('strong');
    otsikko.textContent = T.otsikko;
    const teksti = document.createElement('p');
    teksti.textContent = tarjolla.versio ? T.versio(tarjolla.versio) : T.yleinen;
    const napit = document.createElement('div');
    napit.className = 'paivitys-napit';
    const myohemmin = document.createElement('button');
    myohemmin.type = 'button';
    myohemmin.className = 'paivitys-nappi paivitys-toissijainen';
    myohemmin.textContent = T.myohemmin;
    myohemmin.addEventListener('click', () => {
        try { storage?.setItem(PAIVITYS_KEY, ohitusArvo(tarjolla.avain)); } catch { /* ei tallennusta */ }
        sulje();
    });
    const paivita = document.createElement('button');
    paivita.type = 'button';
    paivita.className = 'paivitys-nappi';
    paivita.textContent = T.paivita;
    paivita.addEventListener('click', () => {
        sulje();
        avaaKauppa();
    });
    napit.append(myohemmin, paivita);
    kortti.append(otsikko, teksti, napit);
    document.body.appendChild(kortti);
}

async function tarkista() {
    if (kaynnissa || kortti) return;
    if (Date.now() - edellinen < TARKISTUSVALI_MS) return;
    kaynnissa = true;
    try {
        const info = TESTI
            ? { currentVersionName: '0', availableVersionName: TESTI }
            : await haeKaupanVersio();
        // Haku onnistui tai epäonnistui: seuraava yritys vasta tarkistusvälin päästä
        edellinen = Date.now();
        const tarjolla = uudempiKaupassa(info, TESTI ? 'ios' : platformName());
        const ohitus = lueOhitus(storage?.getItem(PAIVITYS_KEY));
        if (!naytetaanko({ tarjolla, ohitus })) return;
        // Esittely tai uutta-ikkuna ensin: ilmoitus vasta sen jälkeen
        while (esittelyAuki()) await new Promise(r => setTimeout(r, 1500));
        nayta(tarjolla);
    } catch {
        // Ilmoitus ei ole välttämätön
    } finally {
        kaynnissa = false;
    }
}

export function startPaivitys() {
    if (TESTI) {
        setTimeout(tarkista, VIIVE_MS);
        return;
    }
    if (KUVAUSTILA || !isNative()) return;
    setTimeout(tarkista, VIIVE_MS);
    onAppResume(() => tarkista());
}
