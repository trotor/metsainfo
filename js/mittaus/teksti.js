/** Mittaa kartalta -tekstit suomeksi, ruotsiksi ja englanniksi (#41). */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        nappi: 'Mittaa',
        kuvaus: 'Matka ja pinta-ala kartalta tai kävellen.',
        otsikko: 'Mittaa kartalta',
        sulje: 'Sulje',
        kokeilu: 'Kokeilu',
        ohje: 'Napauta kartalta pisteitä. Kolmesta pisteestä alkaen näet myös alueen pinta-alan.',
        tauko: 'Mittaus odottaa. Jatka napauttamalla kartalta.',
        jatka: 'Jatka mittausta',
        matka: 'Matka',
        ala: 'Pinta-ala',
        ymparys: 'Ympärysmitta',
        pisteita: (n) => (n === 1 ? '1 piste' : `${n} pistettä`),
        omaSijainti: '+ Oma sijainti',
        haetaanSijaintia: 'Haetaan sijaintia…',
        eiSijaintia: 'Sijaintia ei saatu. Napauta kohta kartalta.',
        tarkkuus: (m) => `Sijainnin tarkkuus noin ${m} m`,
        kumoa: 'Kumoa',
        tyhjenna: 'Tyhjennä',
        leikkaa: 'Alue leikkaa itseään, joten pinta-ala ei ole luotettava.',
        huom: 'Mittaus on suuntaa-antava eikä korvaa kiinteistö- tai rajankäyntiä. Mittausta ei tallenneta.'
    },
    sv: {
        nappi: 'Mät',
        kuvaus: 'Sträcka och areal på kartan eller till fots.',
        otsikko: 'Mät på kartan',
        sulje: 'Stäng',
        kokeilu: 'Försök',
        ohje: 'Tryck på kartan för att lägga till punkter. Från tre punkter ser du också områdets areal.',
        tauko: 'Mätningen väntar. Fortsätt genom att trycka på kartan.',
        jatka: 'Fortsätt mäta',
        matka: 'Sträcka',
        ala: 'Areal',
        ymparys: 'Omkrets',
        pisteita: (n) => (n === 1 ? '1 punkt' : `${n} punkter`),
        omaSijainti: '+ Min position',
        haetaanSijaintia: 'Positionen hämtas…',
        eiSijaintia: 'Positionen kunde inte fastställas. Tryck på platsen på kartan.',
        tarkkuus: (m) => `Positionens noggrannhet cirka ${m} m`,
        kumoa: 'Ångra',
        tyhjenna: 'Töm',
        leikkaa: 'Området skär sig självt, så arealen är inte tillförlitlig.',
        huom: 'Mätningen är riktgivande och ersätter inte en fastighets- eller rågångsförrättning. Mätningen sparas inte.'
    },
    en: {
        nappi: 'Measure',
        kuvaus: 'Distance and area on the map or on foot.',
        otsikko: 'Measure on the map',
        sulje: 'Close',
        kokeilu: 'Trial',
        ohje: 'Tap points on the map. From three points on you also see the area.',
        tauko: 'Measuring is paused. Continue by tapping the map.',
        jatka: 'Continue measuring',
        matka: 'Distance',
        ala: 'Area',
        ymparys: 'Perimeter',
        pisteita: (n) => (n === 1 ? '1 point' : `${n} points`),
        omaSijainti: '+ My location',
        haetaanSijaintia: 'Getting your location…',
        eiSijaintia: 'Could not get your location. Tap the spot on the map.',
        tarkkuus: (m) => `Location accuracy about ${m} m`,
        kumoa: 'Undo',
        tyhjenna: 'Clear',
        leikkaa: 'The area crosses itself, so the area figure is not reliable.',
        huom: 'The measurement is indicative and does not replace an official boundary survey. It is not saved.'
    }
};

const OHJE = {
    fi: {
        otsikko: 'Mittaa kartalta',
        html: `<p>Työkaluista <strong>Mittaa</strong>: napauta kartalta pisteitä, niin näet matkan (esim. ajouran pituus). Kolmesta pisteestä alkaen näet myös suljetun alueen <strong>pinta-alan</strong> ja ympärysmitan (esim. hakkuualan tai taimikon koko).</p>
<p><strong>+ Oma sijainti</strong> lisää sijaintisi pisteeksi, joten alueen voi kiertää kävellen ja lisätä pisteen jokaisessa kulmassa. <strong>Kumoa</strong> poistaa viimeisen pisteen. Mittaus on suuntaa-antava, eikä sitä tallenneta.</p>
<p>Sovelluksessa Mittaa kuuluu hinta-arvion kertaostoon. Verkkoversiossa se on maksuton.</p>`
    },
    sv: {
        otsikko: 'Mät på kartan',
        html: `<p>Under Verktyg finns <strong>Mät</strong>: tryck på punkter på kartan så ser du sträckan (t.ex. en körvägs längd). Från tre punkter ser du också det slutna områdets <strong>areal</strong> och omkrets (t.ex. ett avverknings- eller plantområdes storlek).</p>
<p><strong>+ Min position</strong> lägger till din position som punkt, så du kan gå runt området och lägga till en punkt i varje hörn. <strong>Ångra</strong> tar bort den senaste punkten. Mätningen är riktgivande och sparas inte.</p>
<p>I appen ingår Mät i engångsköpet för virkesaffärsuppskattningen. I webbversionen är den avgiftsfri.</p>`
    },
    en: {
        otsikko: 'Measure on the map',
        html: `<p>Under Tools, <strong>Measure</strong>: tap points on the map to see the distance (e.g. the length of a strip road). From three points on you also see the <strong>area</strong> and perimeter of the closed shape (e.g. the size of a felling area or seedling stand).</p>
<p><strong>+ My location</strong> adds your location as a point, so you can walk around an area and add a point at each corner. <strong>Undo</strong> removes the last point. The measurement is indicative and is not saved.</p>
<p>In the app, Measure is part of the timber sale estimate purchase. In the web version it is free.</p>`
    }
};
for (const lang of Object.keys(OHJE)) TEKSTIT[lang].ohjeOsio = OHJE[lang];

export const T = pick(TEKSTIT);
