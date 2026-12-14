/**
 * Päivitysilmoituksen puhdas logiikka: onko kaupassa asennettua uudempi
 * versio ja näytetäänkö siitä ilmoitus.
 *
 * Kaupan versio tulee kaupasta itsestään (iOS: App Storen haku, Android:
 * Play-kaupan päivitysrajapinta), ei verkkoversion version.js:stä: verkko
 * julkaistaan heti pushista, ennen kuin kaupat ovat hyväksyneet version.
 */

export const PAIVITYS_KEY = 'metsainfo.paivitys';
/** Myöhemmin-napin jälkeen sama versio muistutetaan uudelleen viikon päästä. */
export const MUISTUTUSVALI_MS = 7 * 24 * 60 * 60 * 1000;
/** Play Core UpdateAvailability.UPDATE_AVAILABLE (@capawesome/capacitor-app-update) */
export const PAIVITYS_SAATAVILLA = 2;

/** Versionumeron osat lukuina, esim. '4.10.0' → [4, 10, 0]; virheellinen → null. */
function osat(versio) {
    const s = String(versio ?? '').trim();
    if (!/^\d+(\.\d+)*$/.test(s)) return null;
    return s.split('.').map(Number);
}

/**
 * Vertaa versioita osa kerrallaan lukuina ('4.10.0' > '4.9.0', '1.0' = '1.0.0').
 * Palauttaa 1, 0 tai -1; null, jos kumpi tahansa ei ole versionumero.
 */
export function vertaaVersioita(a, b) {
    const x = osat(a);
    const y = osat(b);
    if (!x || !y) return null;
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (x[i] ?? 0) - (y[i] ?? 0);
        if (d) return d > 0 ? 1 : -1;
    }
    return 0;
}

/**
 * Kaupan uudempi versio pluginin vastauksesta tai null.
 * iOS: App Storen versionumero verrataan asennettuun (avain 'ios:4.3.1').
 * Android: Play kertoo vain versionCoden (avain 'android:270'), ei numeroa.
 */
export function uudempiKaupassa(info, alusta) {
    if (!info || typeof info !== 'object') return null;
    if (alusta === 'ios') {
        const versio = info.availableVersionName;
        return vertaaVersioita(versio, info.currentVersionName) === 1
            ? { avain: `ios:${versio}`, versio }
            : null;
    }
    if (alusta === 'android') {
        const saatavilla = Number(info.availableVersionCode);
        const nykyinen = Number(info.currentVersionCode);
        if (info.updateAvailability !== PAIVITYS_SAATAVILLA) return null;
        if (!Number.isInteger(saatavilla) || !Number.isInteger(nykyinen) || saatavilla <= nykyinen) return null;
        return { avain: `android:${saatavilla}`, versio: null };
    }
    return null;
}

/** Tallennettu ohitus { avain, aika } tai null. */
export function lueOhitus(raw) {
    try {
        const o = JSON.parse(raw ?? 'null');
        return o && typeof o.avain === 'string' && Number.isFinite(o.aika) ? o : null;
    } catch {
        return null;
    }
}

export function ohitusArvo(avain, now = Date.now()) {
    return JSON.stringify({ avain, aika: now });
}

/** Näytetäänkö ilmoitus: uudempi versio on tarjolla, eikä juuri sitä ole ohitettu viikon sisällä. */
export function naytetaanko({ tarjolla, ohitus, now = Date.now() }) {
    if (!tarjolla) return false;
    if (!ohitus || ohitus.avain !== tarjolla.avain) return true;
    return now - ohitus.aika >= MUISTUTUSVALI_MS;
}
