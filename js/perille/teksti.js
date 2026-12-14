/** Vie perille -tekstit suomeksi, ruotsiksi ja englanniksi (#40). */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        nappi: 'Vie perille',
        kuvaus: 'Suunta ja matka huomioon, kuvioon tai kartan kohtaan.',
        otsikko: 'Vie perille',
        sulje: 'Sulje',
        kokeilu: 'Kokeilu',
        valitse: 'Napauta kartalta kohde, johon haluat mennä. Voit valita kohteeksi myös huomion tai kuvion niiden tiedoista.',
        kohdeKartalta: 'Kohta kartalla',
        napautaKohde: 'Napauta kartalta kohde.',
        kuvio: (n) => `Kuvio ${n}`,
        vaihda: 'Vaihda kohde',
        lopeta: 'Lopeta',
        haetaanSijaintia: 'Haetaan sijaintia…',
        eiSijaintia: 'Sijaintia ei saatu. Salli sijainti laitteen asetuksista ja yritä uudelleen.',
        yrita: 'Yritä uudelleen',
        perilla: 'Olet perillä',
        suunnat: { p: 'pohjoiseen', ko: 'koilliseen', i: 'itään', ka: 'kaakkoon', e: 'etelään', lo: 'lounaaseen', l: 'länteen', lu: 'luoteeseen' },
        pohjoinenYlhaalla: 'Nuoli pohjoinen ylhäällä (kompassi ei käytössä)',
        kompassilla: 'Nuoli osoittaa kompassin mukaan',
        tarkkuus: (m) => `Sijainnin tarkkuus ±${m} m`,
        vanhaSijainti: 'Odotetaan tuoretta sijaintia',
        huom: 'Suunta on suuntaa-antava. Luotettavin opas on, että matka lyhenee.'
    },
    sv: {
        nappi: 'Visa vägen',
        kuvaus: 'Riktning och avstånd till en observation, figur eller plats på kartan.',
        otsikko: 'Visa vägen',
        sulje: 'Stäng',
        kokeilu: 'Försök',
        valitse: 'Tryck på kartan där du vill gå. Du kan också välja en observation eller figur som mål i deras uppgifter.',
        kohdeKartalta: 'Plats på kartan',
        napautaKohde: 'Tryck på målet på kartan.',
        kuvio: (n) => `Figur ${n}`,
        vaihda: 'Byt mål',
        lopeta: 'Avsluta',
        haetaanSijaintia: 'Positionen hämtas…',
        eiSijaintia: 'Positionen kunde inte fastställas. Tillåt position i enhetens inställningar och försök igen.',
        yrita: 'Försök igen',
        perilla: 'Du är framme',
        suunnat: { p: 'norrut', ko: 'mot nordost', i: 'österut', ka: 'mot sydost', e: 'söderut', lo: 'mot sydväst', l: 'västerut', lu: 'mot nordväst' },
        pohjoinenYlhaalla: 'Pilen med norr uppåt (kompassen används inte)',
        kompassilla: 'Pilen visar enligt kompassen',
        tarkkuus: (m) => `Positionens noggrannhet ±${m} m`,
        vanhaSijainti: 'Väntar på en färsk position',
        huom: 'Riktningen är ungefärlig. Den säkraste vägvisaren är att avståndet minskar.'
    },
    en: {
        nappi: 'Guide me there',
        kuvaus: 'Direction and distance to a note, stand or spot on the map.',
        otsikko: 'Guide me there',
        sulje: 'Close',
        kokeilu: 'Trial',
        valitse: 'Tap the spot on the map you want to go to. You can also pick a note or stand as the target from its details.',
        kohdeKartalta: 'Spot on the map',
        napautaKohde: 'Tap the target on the map.',
        kuvio: (n) => `Stand ${n}`,
        vaihda: 'Change target',
        lopeta: 'Stop',
        haetaanSijaintia: 'Getting your location…',
        eiSijaintia: 'Could not get your location. Allow location in the device settings and try again.',
        yrita: 'Try again',
        perilla: 'You have arrived',
        suunnat: { p: 'north', ko: 'northeast', i: 'east', ka: 'southeast', e: 'south', lo: 'southwest', l: 'west', lu: 'northwest' },
        pohjoinenYlhaalla: 'Arrow with north up (compass not in use)',
        kompassilla: 'The arrow follows the compass',
        tarkkuus: (m) => `Location accuracy ±${m} m`,
        vanhaSijainti: 'Waiting for a fresh location',
        huom: 'The direction is approximate. The most reliable guide is the distance getting shorter.'
    }
};

const OHJE = {
    fi: {
        otsikko: 'Vie perille',
        html: `<p><strong>Vie perille</strong> opastaa maastossa kohteeseen: kortti näyttää matkan, ilmansuunnan ja nuolen, ja kartalla on viiva sijainnistasi kohteeseen. Kohteeksi voi valita <strong>huomion</strong> (esim. tuulenkaato tai rajapyykki) sen tiedoista, <strong>kuvion</strong> kuvion tiedoista tai minkä tahansa kohdan <strong>kartalta</strong>.</p>
<p>Nuoli kääntyy puhelimen kompassin mukaan. Kompassi näyttää magneettisen pohjoisen, joka poikkeaa Suomessa tosipohjoisesta muutamia asteita, joten seuraa ennen kaikkea sitä, että matka lyhenee. Opastus kulkee suoraan, ei teitä pitkin. Vie perille kuuluu hinta-arvion kertaostoon.</p>`
    },
    sv: {
        otsikko: 'Visa vägen',
        html: `<p><strong>Visa vägen</strong> guidar dig till ett mål i terrängen: kortet visar avstånd, väderstreck och en pil, och på kartan finns en linje från din position till målet. Som mål kan du välja en <strong>observation</strong> (t.ex. ett vindfälle eller ett rån) i dess uppgifter, en <strong>figur</strong> i figurens uppgifter eller vilken plats som helst <strong>på kartan</strong>.</p>
<p>Pilen vrider sig enligt telefonens kompass. Kompassen visar magnetisk nord, som i Finland avviker några grader från geografisk nord, så följ framför allt att avståndet minskar. Vägvisningen går rakt, inte längs vägar. Visa vägen ingår i engångsköpet för virkesaffärsuppskattningen.</p>`
    },
    en: {
        otsikko: 'Guide me there',
        html: `<p><strong>Guide me there</strong> guides you to a target in the field: the card shows the distance, compass direction and an arrow, and the map shows a line from your location to the target. The target can be a <strong>note</strong> (e.g. a windthrow or boundary marker) from its details, a <strong>stand</strong> from the stand details, or any spot <strong>on the map</strong>.</p>
<p>The arrow turns with the phone's compass. The compass shows magnetic north, which in Finland differs from true north by a few degrees, so above all follow the distance getting shorter. Guidance is in a straight line, not along roads. Guide me there is part of the timber sale estimate purchase.</p>`
    }
};
for (const lang of Object.keys(OHJE)) TEKSTIT[lang].ohjeOsio = OHJE[lang];

export const T = pick(TEKSTIT);
