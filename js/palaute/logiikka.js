/**
 * Inetorin yhteisen palautelomakkeen osoite (puhdas logiikka). Sama lomake
 * kuin muissa Inetorin sovelluksissa.
 *
 * Osoitteessa on vain sovellus, versio, alusta ja kieli. Ei koskaan sijaintia,
 * kiinteistötunnusta eikä sivun omaa osoitetta (tietosuojaseloste).
 */

const LOMAKE = 'https://inetor.fi/feedback/';

export function palauteUrl({ versio, alusta, kieli }) {
    const url = new URL(LOMAKE);
    url.searchParams.set('app', 'metsainfo');
    if (versio) url.searchParams.set('v', versio);
    url.searchParams.set('p', alusta);
    url.searchParams.set('lang', kieli);
    return url.href;
}
