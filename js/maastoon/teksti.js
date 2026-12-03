/** Maastoon ilman verkkoa -tekstit suomeksi, ruotsiksi ja englanniksi (#44). */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        nappi: 'Ilman verkkoa',
        kuvaus: 'Kiinteistön kartta ja tiedot laitteelle maastoon',
        otsikko: 'Maastoon ilman verkkoa',
        sulje: 'Sulje',
        kokeilu: 'Kokeilu',
        eiTuettu: 'Tämä laite tai selain ei tue tallennusta.',
        avaaKiinteisto: 'Avaa kiinteistö, niin voit tallentaa sen kartan ja metsävaratiedot laitteelle.',
        eiValinta: 'Kuviovalintaa ei voi tallentaa. Avaa kiinteistö.',
        tasot: 'Tallennettava kartta',
        tasoNimet: { peruskartta: 'Peruskartta', taustakartta: 'Taustakartta', ortokuva: 'Ilmakuva' },
        arvio: (ruutuja, koko) => `${ruutuja} karttaruutua, noin ${koko}`,
        liianIso: 'Alue on liian suuri tallennettavaksi. Valitse vähemmän karttoja.',
        valitseTaso: 'Valitse vähintään yksi kartta.',
        tallenna: 'Tallenna laitteelle',
        paivita: 'Päivitä tallennus',
        tallennettu: (pvm) => `Tallennettu ${pvm}`,
        ladataan: (n, kaikki) => `Ladataan karttaa: ${n} / ${kaikki}`,
        keskeyta: 'Keskeytä',
        keskeytetty: 'Tallennus keskeytettiin.',
        valmis: 'Kiinteistö on tallennettu laitteelle.',
        puuttuu: (n) => `${n} karttaruutua jäi lataamatta. Päivitä tallennus, kun yhteys on parempi.`,
        eiTilaa: 'Laitteella ei ole tarpeeksi tilaa.',
        epaonnistui: 'Tallennus epäonnistui.',
        tallennetut: 'Tallennetut kiinteistöt',
        eiTallennettuja: 'Ei vielä tallennettuja kiinteistöjä.',
        avaa: 'Avaa',
        poista: 'Poista',
        poistaVarmasti: 'Poista varmasti',
        poistettu: 'Tallennus poistettu.',
        tiedotPuuttuvat: 'Tallennetut tiedot eivät ole enää laitteella. Tallenna kiinteistö uudelleen.',
        kaytossa: (koko) => `Tallennukset vievät noin ${koko}.`,
        kuvaukset: (tasot) => tasot.join(', '),
        huom: 'Tallennettu kiinteistö avautuu tästä myös ilman verkkoa. Naapurikiinteistöjen rajat, luontokohteet ja metsänkäyttöilmoitukset vaativat verkon.'
    },
    sv: {
        nappi: 'Utan nät',
        kuvaus: 'Fastighetens karta och uppgifter till enheten för terrängen',
        otsikko: 'Till terrängen utan nät',
        sulje: 'Stäng',
        kokeilu: 'Försök',
        eiTuettu: 'Den här enheten eller webbläsaren stöder inte lagring.',
        avaaKiinteisto: 'Öppna en fastighet så kan du spara dess karta och skogsuppgifter på enheten.',
        eiValinta: 'Ett figurval kan inte sparas. Öppna en fastighet.',
        tasot: 'Karta som sparas',
        tasoNimet: { peruskartta: 'Grundkarta', taustakartta: 'Bakgrundskarta', ortokuva: 'Flygbild' },
        arvio: (ruutuja, koko) => `${ruutuja} kartrutor, cirka ${koko}`,
        liianIso: 'Området är för stort för att sparas. Välj färre kartor.',
        valitseTaso: 'Välj minst en karta.',
        tallenna: 'Spara på enheten',
        paivita: 'Uppdatera',
        tallennettu: (pvm) => `Sparad ${pvm}`,
        ladataan: (n, kaikki) => `Kartan laddas: ${n} / ${kaikki}`,
        keskeyta: 'Avbryt',
        keskeytetty: 'Sparandet avbröts.',
        valmis: 'Fastigheten har sparats på enheten.',
        puuttuu: (n) => `${n} kartrutor laddades inte. Uppdatera när förbindelsen är bättre.`,
        eiTilaa: 'Det finns inte tillräckligt med utrymme på enheten.',
        epaonnistui: 'Sparandet misslyckades.',
        tallennetut: 'Sparade fastigheter',
        eiTallennettuja: 'Inga sparade fastigheter ännu.',
        avaa: 'Öppna',
        poista: 'Ta bort',
        poistaVarmasti: 'Bekräfta borttagning',
        poistettu: 'Sparningen har tagits bort.',
        tiedotPuuttuvat: 'De sparade uppgifterna finns inte längre på enheten. Spara fastigheten på nytt.',
        kaytossa: (koko) => `Sparningarna tar cirka ${koko}.`,
        kuvaukset: (tasot) => tasot.join(', '),
        huom: 'En sparad fastighet öppnas här även utan nät. Grannfastigheternas gränser, naturobjekt och skogsbruksanmälningar kräver nät.'
    },
    en: {
        nappi: 'Offline',
        kuvaus: 'Property map and data on the device for the field',
        otsikko: 'Offline in the field',
        sulje: 'Close',
        kokeilu: 'Trial',
        eiTuettu: 'This device or browser does not support saving.',
        avaaKiinteisto: 'Open a property to save its map and forest data on the device.',
        eiValinta: 'A stand selection cannot be saved. Open a property.',
        tasot: 'Map to save',
        tasoNimet: { peruskartta: 'Topographic map', taustakartta: 'Background map', ortokuva: 'Aerial photo' },
        arvio: (ruutuja, koko) => `${ruutuja} map tiles, about ${koko}`,
        liianIso: 'The area is too large to save. Choose fewer maps.',
        valitseTaso: 'Choose at least one map.',
        tallenna: 'Save on device',
        paivita: 'Update saved copy',
        tallennettu: (pvm) => `Saved ${pvm}`,
        ladataan: (n, kaikki) => `Downloading map: ${n} / ${kaikki}`,
        keskeyta: 'Cancel',
        keskeytetty: 'Saving was cancelled.',
        valmis: 'The property has been saved on the device.',
        puuttuu: (n) => `${n} map tiles could not be downloaded. Update when the connection is better.`,
        eiTilaa: 'There is not enough space on the device.',
        epaonnistui: 'Saving failed.',
        tallennetut: 'Saved properties',
        eiTallennettuja: 'No saved properties yet.',
        avaa: 'Open',
        poista: 'Delete',
        poistaVarmasti: 'Confirm delete',
        poistettu: 'Saved copy deleted.',
        tiedotPuuttuvat: 'The saved data is no longer on the device. Save the property again.',
        kaytossa: (koko) => `Saved copies take about ${koko}.`,
        kuvaukset: (tasot) => tasot.join(', '),
        huom: 'A saved property opens from here even without a connection. Neighbouring boundaries, habitats and forest use declarations need a connection.'
    }
};

const OHJE = {
    fi: {
        otsikko: 'Maastoon ilman verkkoa',
        html: `<p>Työkaluista <strong>Ilman verkkoa</strong>: avatun kiinteistön kartta, rajat ja kuviot tallennetaan laitteelle, jotta ne näkyvät metsässä ilman kenttää. Valitse tallennettavat kartat (ilmakuva vie selvästi eniten tilaa), ja kortti näyttää arvion koosta ennen latausta.</p>
<p>Ilman verkkoa avaa kiinteistö kortin listasta. Oma sijainti, huomiot, Vie perille ja Mittaa toimivat tavalliseen tapaan. Tallennuksen voi päivittää ja poistaa kortista. Toiminto kuuluu hinta-arvion kertaostoon.</p>`
    },
    sv: {
        otsikko: 'Till terrängen utan nät',
        html: `<p>Under Verktyg finns <strong>Utan nät</strong>: kartan, gränserna och figurerna för den öppna fastigheten sparas på enheten så att de syns i skogen utan täckning. Välj vilka kartor som sparas (flygbilden tar klart mest utrymme), så visar kortet en uppskattning av storleken innan laddningen.</p>
<p>Utan nät öppnar du fastigheten från listan i kortet. Egen position, observationer, Visa vägen och Mät fungerar som vanligt. Sparningen kan uppdateras och tas bort i kortet. Funktionen ingår i engångsköpet för virkesaffärsuppskattningen.</p>`
    },
    en: {
        otsikko: 'Offline in the field',
        html: `<p>Under Tools, <strong>Offline</strong>: the map, boundaries and stands of the open property are saved on the device so they show in the forest without a signal. Choose which maps to save (the aerial photo takes by far the most space); the card shows an estimated size before downloading.</p>
<p>Without a connection, open the property from the list in the card. Your location, notes, Guide me there and Measure work as usual. The saved copy can be updated and deleted in the card. The feature is part of the timber sale estimate purchase.</p>`
    }
};
for (const lang of Object.keys(OHJE)) TEKSTIT[lang].ohjeOsio = OHJE[lang];

export const T = pick(TEKSTIT);
