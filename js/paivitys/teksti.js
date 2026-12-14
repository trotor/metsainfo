/** Päivitysilmoituksen tekstit suomeksi, ruotsiksi ja englanniksi. */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        otsikko: 'Uusi versio saatavilla',
        versio: (v) => `Metsäinfo ${v} on ladattavissa. Päivitä, niin saat uusimmat korjaukset ja toiminnot.`,
        yleinen: 'Metsäinfosta on uudempi versio. Päivitä, niin saat uusimmat korjaukset ja toiminnot.',
        paivita: 'Päivitä',
        myohemmin: 'Myöhemmin'
    },
    sv: {
        otsikko: 'Ny version tillgänglig',
        versio: (v) => `Metsäinfo ${v} kan laddas ner. Uppdatera för att få de senaste rättelserna och funktionerna.`,
        yleinen: 'Det finns en nyare version av Metsäinfo. Uppdatera för att få de senaste rättelserna och funktionerna.',
        paivita: 'Uppdatera',
        myohemmin: 'Senare'
    },
    en: {
        otsikko: 'New version available',
        versio: (v) => `Metsäinfo ${v} is available. Update to get the latest fixes and features.`,
        yleinen: 'A newer version of Metsäinfo is available. Update to get the latest fixes and features.',
        paivita: 'Update',
        myohemmin: 'Later'
    }
};

export const T = pick(TEKSTIT);
