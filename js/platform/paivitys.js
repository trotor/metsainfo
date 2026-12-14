/**
 * Kaupan uusin versio ja kauppasivun avaus (@capawesome/capacitor-app-update).
 * iOS: App Storen haku (itunes.apple.com/lookup, Suomen kauppa: sovellus on
 * vain Suomessa, eikä haku ilman maata löydä sitä). Android: Play-kaupan
 * päivitysrajapinta, joka ei toimi kaupan ulkopuolelta asennetussa
 * sovelluksessa eikä emulaattorissa ilman Play-kauppaa.
 *
 * Virhe, aikakatkaisu tai verkon puute palauttaa null: ilmoitus jää pois.
 */

import { isNative } from './index.js';

/** App Storen Apple ID (sama kuin kauppalinkissä) */
export const APP_STORE_ID = '6832988855';

// Moduuli ladataan vasta tarvittaessa. Plugin-oliota ei saa palauttaa Promisesta:
// Capacitorin välityskerros vastaisi then-kutsuun virheellä ("AppUpdate.then() is not implemented")
const lataa = () => import('@capawesome/capacitor-app-update');

export async function haeKaupanVersio({ timeoutMs = 15000 } = {}) {
    if (!isNative()) return null;
    let timer;
    try {
        const aikaraja = new Promise((resolve) => { timer = setTimeout(() => resolve(null), timeoutMs); });
        const haku = lataa().then(({ AppUpdate }) => AppUpdate.getAppUpdateInfo({ country: 'fi' }));
        return await Promise.race([haku, aikaraja]);
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

export async function avaaKauppa() {
    try {
        const { AppUpdate } = await lataa();
        await AppUpdate.openAppStore({ appId: APP_STORE_ID });
    } catch {
        // Kauppaa ei saatu auki: ilmoitus on jo suljettu, ei muuta tehtävää
    }
}
