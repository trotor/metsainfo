/** Palautelinkin tekstit suomeksi, ruotsiksi ja englanniksi. */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: { nappi: 'Palaute ja ideat' },
    sv: { nappi: 'Respons och idéer' },
    en: { nappi: 'Feedback and ideas' }
};

export const T = pick(TEKSTIT);
