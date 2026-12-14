/** Vienti-tekstit suomeksi, ruotsiksi ja englanniksi (#42). */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        nappi: 'Vie tiedostoksi',
        kuvaus: 'Rajat, kuviot ja huomiot GPX-, KML- tai GeoJSON-tiedostona.',
        otsikko: 'Vie tiedostoksi',
        sulje: 'Sulje',
        kokeilu: 'Kokeilu',
        eiKiinteistoa: 'Ei avattua kiinteistöä. Avaa kiinteistö tai valitse kuvioita, jos haluat viedä rajat ja kuviot.',
        valinta: (n) => `Kuviovalinta, ${n} kuviota`,
        rajat: 'Kiinteistön rajat',
        kuviot: (n) => `Kuviot (${n})`,
        huomiot: (n) => `Huomiot (${n})`,
        muoto: 'Muoto',
        ohjeet: {
            geojson: 'GeoJSON: paikkatieto-ohjelmat, esim. QGIS. Kuvioiden tiedot mukana.',
            kml: 'KML: Google Earth ja moni karttasovellus. Kuvioiden tiedot kuvauksessa.',
            gpx: 'GPX: GPS-laitteet ja retkeilysovellukset. Rajat reitteinä ja huomiot reittipisteinä, koska GPX ei tunne alueita.'
        },
        vie: 'Vie',
        valitseJotain: 'Valitse vähintään yksi vietävä asia.',
        yksityisyys: 'Tiedosto sisältää huomioidesi tekstit. Kuvia ei viedä.',
        valmis: 'Tiedosto valmis',
        epaonnistui: 'Tiedoston jako epäonnistui.',
        kansiot: { raja: 'Rajat', kuvio: 'Kuviot', huomio: 'Huomiot' },
        kuvio: 'Kuvio',
        huomioita: 'Metsäinfon huomiot'
    },
    sv: {
        nappi: 'Exportera till fil',
        kuvaus: 'Gränser, figurer och observationer som GPX-, KML- eller GeoJSON-fil.',
        otsikko: 'Exportera till fil',
        sulje: 'Stäng',
        kokeilu: 'Försök',
        eiKiinteistoa: 'Ingen fastighet är öppen. Öppna en fastighet eller välj figurer om du vill exportera gränser och figurer.',
        valinta: (n) => `Figurval, ${n} figurer`,
        rajat: 'Fastighetens gränser',
        kuviot: (n) => `Figurer (${n})`,
        huomiot: (n) => `Observationer (${n})`,
        muoto: 'Format',
        ohjeet: {
            geojson: 'GeoJSON: GIS-program, t.ex. QGIS. Figurernas uppgifter ingår.',
            kml: 'KML: Google Earth och många kartappar. Figurernas uppgifter i beskrivningen.',
            gpx: 'GPX: GPS-enheter och friluftsappar. Gränser som spår och observationer som vägpunkter, eftersom GPX inte känner till områden.'
        },
        vie: 'Exportera',
        valitseJotain: 'Välj minst en sak att exportera.',
        yksityisyys: 'Filen innehåller texterna i dina observationer. Bilder exporteras inte.',
        valmis: 'Filen är klar',
        epaonnistui: 'Det gick inte att dela filen.',
        kansiot: { raja: 'Gränser', kuvio: 'Figurer', huomio: 'Observationer' },
        kuvio: 'Figur',
        huomioita: 'Observationer från Metsäinfo'
    },
    en: {
        nappi: 'Export to file',
        kuvaus: 'Boundaries, stands and notes as a GPX, KML or GeoJSON file.',
        otsikko: 'Export to file',
        sulje: 'Close',
        kokeilu: 'Trial',
        eiKiinteistoa: 'No property is open. Open a property or select stands if you want to export boundaries and stands.',
        valinta: (n) => `Stand selection, ${n} stands`,
        rajat: 'Property boundaries',
        kuviot: (n) => `Stands (${n})`,
        huomiot: (n) => `Notes (${n})`,
        muoto: 'Format',
        ohjeet: {
            geojson: 'GeoJSON: GIS software, e.g. QGIS. Stand data included.',
            kml: 'KML: Google Earth and many map apps. Stand data in the description.',
            gpx: 'GPX: GPS devices and outdoor apps. Boundaries as tracks and notes as waypoints, because GPX has no areas.'
        },
        vie: 'Export',
        valitseJotain: 'Choose at least one thing to export.',
        yksityisyys: 'The file contains the text of your notes. Photos are not exported.',
        valmis: 'File ready',
        epaonnistui: 'Sharing the file failed.',
        kansiot: { raja: 'Boundaries', kuvio: 'Stands', huomio: 'Notes' },
        kuvio: 'Stand',
        huomioita: 'Notes from Metsäinfo'
    }
};

const OHJE = {
    fi: {
        otsikko: 'Vie tiedostoksi',
        html: `<p>Työkaluista <strong>Vie tiedostoksi</strong>: avatun kiinteistön tai kuviovalinnan rajat, kuviot tietoineen ja huomiot tiedostona, jonka voi avata toisessa ohjelmassa tai lähettää esimerkiksi metsäurakoitsijalle.</p>
<ul><li><strong>GeoJSON</strong>: paikkatieto-ohjelmat, kuten QGIS</li><li><strong>KML</strong>: Google Earth ja moni karttasovellus</li><li><strong>GPX</strong>: GPS-laitteet ja retkeilysovellukset (rajat reitteinä, huomiot reittipisteinä)</li></ul>
<p>Kuviovalinnasta viedään vain valittujen kuvioiden alueella olevat huomiot. Ilman avattua kiinteistöä voit viedä kaikki huomiosi. Kuvia ei viedä. Sovelluksessa vienti kuuluu hinta-arvion kertaostoon. Verkkoversiossa se on maksuton.</p>`
    },
    sv: {
        otsikko: 'Exportera till fil',
        html: `<p>Under Verktyg finns <strong>Exportera till fil</strong>: gränserna för den öppna fastigheten eller figurvalet, figurerna med uppgifter och observationerna som en fil som kan öppnas i ett annat program eller skickas t.ex. till en skogsentreprenör.</p>
<ul><li><strong>GeoJSON</strong>: GIS-program, t.ex. QGIS</li><li><strong>KML</strong>: Google Earth och många kartappar</li><li><strong>GPX</strong>: GPS-enheter och friluftsappar (gränser som spår, observationer som vägpunkter)</li></ul>
<p>Från ett figurval exporteras bara observationer inom de valda figurerna. Utan öppen fastighet kan du exportera alla dina observationer. Bilder exporteras inte. I appen ingår exporten i engångsköpet för virkesaffärsuppskattningen. I webbversionen är den avgiftsfri.</p>`
    },
    en: {
        otsikko: 'Export to file',
        html: `<p>Under Tools, <strong>Export to file</strong>: the boundaries of the open property or stand selection, the stands with their data and your notes as a file you can open in another program or send, for example, to a forestry contractor.</p>
<ul><li><strong>GeoJSON</strong>: GIS software such as QGIS</li><li><strong>KML</strong>: Google Earth and many map apps</li><li><strong>GPX</strong>: GPS devices and outdoor apps (boundaries as tracks, notes as waypoints)</li></ul>
<p>From a stand selection only the notes inside the selected stands are exported. With no property open you can export all your notes. Photos are not exported. In the app, export is part of the timber sale estimate purchase. In the web version it is free.</p>`
    }
};
for (const lang of Object.keys(OHJE)) TEKSTIT[lang].ohjeOsio = OHJE[lang];

export const T = pick(TEKSTIT);
