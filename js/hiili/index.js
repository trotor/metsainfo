/**
 * Hiili (kokeilu, #43): puuston hiilivarasto ja vuotuinen sidonta (t CO₂)
 * kiinteistön ja kuviovalinnan yhteenvetoon sekä kuvion tietoihin.
 * Hinta-arvion kertaostossa (js/features.js 'hiili'); lukittuna yhteenvedossa
 * esittely, joka avaa ostonäkymän. Vain kokeilubuildissa (VITE_KOKEILU=1).
 * Laskenta ja lähteet: ./logiikka.js ja docs/hiililaskenta.md.
 */

import './hiili.css';
import { on, VIESTIT } from '../vayla.js';
import { formatNumber } from '../utils.js';
import { locale } from '../i18n.js';
import { isUnlocked, kokeiluMerkki } from '../features.js';
import { purchases } from '../platform/purchases.js';
import { addHelpSection } from '../ui/ohje-osiot.js';
import { showPaywall } from '../ui/estimate.js';
import { kuvionHiili, yhteensa } from './logiikka.js';
import { T } from './teksti.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locked = () => !isUnlocked('hiili');
/** Alle 10 yhdellä desimaalilla, muuten kokonaislukuna. */
const fmt = (v) => formatNumber(v, Math.abs(v) < 10 ? 1 : 0, locale());

export function startHiili() {
    addHelpSection({ id: 'hiili', title: T.ohjeOsio.otsikko, html: T.ohjeOsio.html });

    let ctx = null;

    function boxHtml() {
        const badge = kokeiluMerkki('hiili', T.kokeilu) ? `<span class="hi-kokeilu">${esc(T.kokeilu)}</span>` : '';
        const head = `<div class="hi-otsikko"><span>${esc(T.otsikko)}</span>${badge}</div>`;
        if (locked()) {
            return `${head}<p class="hi-teksti">${esc(T.lukittu)}</p>
                <button type="button" class="kortti-btn" data-hi="osta">${esc(T.avaa)}</button>`;
        }
        const t = yhteensa(ctx.features);
        if (!t.varasto && !t.sidonta) return `${head}<p class="hi-teksti">${esc(T.eiTietoja)}</p>`;
        return `${head}
            <dl class="hi-rivit">
                <dt>${esc(T.varasto)}</dt><dd>${esc(T.tonnia(fmt(t.varasto)))}${t.ala ? ` <span>(${esc(T.perHa(fmt(t.varasto / t.ala)))})</span>` : ''}</dd>
                <dt>${esc(T.sidonta)}</dt><dd>${esc(T.vuodessa(fmt(t.sidonta)))}</dd>
            </dl>
            <p class="hi-teksti">${esc(T.selitys)}</p>
            <p class="hi-lahde">${esc(T.lahde)}</p>`;
    }

    function render() {
        const content = ctx?.content;
        if (!content?.isConnected) return;
        content.querySelectorAll('.hiili-laatikko, .hi-lisa').forEach(el => el.remove());
        if (!ctx.features?.length) return;
        // Puuston ydintietojen jälkeen (Tero 14.12.2026: ennen ensimmäisenä)
        const puusto = content.querySelectorAll('.summary-section.group-puusto');
        const anchor = puusto[puusto.length - 1] ?? content.querySelector('.parcel-section');
        if (!anchor) return;
        const box = document.createElement('section');
        box.className = 'summary-section hiili-laatikko';
        box.innerHTML = boxHtml();
        box.addEventListener('click', (e) => { if (e.target.closest('[data-hi="osta"]')) showPaywall(); });
        anchor.after(box);
        if (!locked()) decorateStands();
    }

    function decorateStands() {
        ctx.content.querySelectorAll('.stand-item').forEach(itemEl => {
            const f = ctx.features[Number(itemEl.dataset.index)];
            const details = itemEl.querySelector('.stand-details');
            if (!f || !details) return;
            const h = kuvionHiili(f.properties || {});
            if (!h.varasto && !h.sidonta) return;
            const div = document.createElement('div');
            div.className = 'detail-group hi-lisa';
            div.innerHTML = `<p><strong>${esc(T.kuviolla)}:</strong> ${esc(T.kuvioRivi(fmt(h.varasto), fmt(h.sidonta)))}</p>`;
            const footer = details.querySelector('.detail-footer');
            if (footer) footer.before(div); else details.appendChild(div);
        });
    }

    on(VIESTIT.yhteenveto, (c) => { ctx = c; render(); }, { replay: true });
    on(VIESTIT.tyhjennys, () => { ctx = null; });
    // Osto tai palautus: luvut näkyviin heti (tai pois, jos oikeus poistui)
    purchases.onChange(() => render());
}
