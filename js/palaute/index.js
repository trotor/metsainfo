/**
 * Palaute ja ideat (maksuton): ☰-valikon kohta avaa Inetorin yhteisen
 * palautelomakkeen selaimessa. Sovellus ei itse lähetä mitään.
 */

import { registerMenuItem } from '../ui/tyokalut.js';
import { platformName } from '../platform/index.js';
import { openExternal } from '../platform/ulkoinen.js';
import { getLang } from '../i18n.js';
import { palauteUrl } from './logiikka.js';
import { T } from './teksti.js';

const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5h16v11H11l-4.5 4v-4H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 9h8M8 12h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

export function startPalaute() {
    registerMenuItem({
        id: 'palaute',
        label: T.nappi,
        icon: ICON,
        order: 30,
        onSelect: () => openExternal(palauteUrl({
            versio: typeof VERSION !== 'undefined' ? VERSION.number : '',
            alusta: platformName(),
            kieli: getLang()
        }))
    });
}
