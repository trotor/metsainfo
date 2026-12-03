/**
 * Vienti (kokeilu, #42): avatun kiinteistön tai kuviovalinnan rajat, kuviot
 * ja huomiot GeoJSON-, KML- tai GPX-tiedostona. Hinta-arvion kertaostossa,
 * verkkoversiossa maksuton (js/features.js 'vienti'). Vain kokeilubuildissa
 * (VITE_KOKEILU=1, dynaaminen import app.js:ssä).
 * Suunnitelma: docs/plans/2026-12-03-maastotyokalut-design.md
 *
 * Huomiot kerätään viestillä VIESTIT.vientiHuomiot (huomiot-toiminto vastaa),
 * joten vienti ei tunne huomioiden koodia. Sovelluksessa tiedosto jaetaan
 * jakonäkymällä, verkossa ladataan.
 */

import './vienti.css';
import { on, emit, has, VIESTIT } from '../vayla.js';
import { isUnlocked, kokeiluMerkki } from '../features.js';
import { formatCadastralReference } from '../utils.js';
import { purchases } from '../platform/purchases.js';
import { isNative } from '../platform/index.js';
import { shareTextFile } from '../platform/share.js';
import { showToast } from '../ui/location-ui.js';
import { createCard, cardHeader } from '../ui/kortti.js';
import { registerTool } from '../ui/tyokalut.js';
import { addHelpSection } from '../ui/ohje-osiot.js';
import { showPaywall } from '../ui/estimate.js';
import { kokoa, sisalto, tiedostonimi, MUODOT } from './logiikka.js';
import { T } from './teksti.js';

const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3v11M7.5 9.5L12 14l4.5-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 15v4.5h15V15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locked = () => !isUnlocked('vienti');
const areasOf = (parcel) => (parcel ? (parcel.parts ? parcel.parts : [parcel]).map(p => p.geometry).filter(Boolean) : []);

export function startVienti() {
    addHelpSection({ id: 'vienti', title: T.ohjeOsio.otsikko, html: T.ohjeOsio.html, kokeilu: true });

    const ui = { ctx: null, muoto: 'geojson', mukaan: { rajat: true, kuviot: true, huomiot: true }, busy: false };

    const card = createCard({ id: 'vienti', label: T.nappi, className: 'vienti-kortti', onClose: () => close() });
    const tool = registerTool({
        id: 'vienti', label: T.nappi, description: T.kuvaus, icon: ICON, order: 60,
        onSelect: () => openCard(), onStop: () => close(), locked
    });
    const sync = () => tool.setStatus({ active: card.isOpen, cardOpen: card.isOpen });

    /** Nykyinen kohde: kiinteistö, valinta tai ei mitään (vain huomiot). */
    function target() {
        const parcel = ui.ctx?.parcel || null;
        const valinta = Boolean(parcel?.properties?.valinta);
        const features = (ui.ctx?.features || []).filter(f => f.geometry);
        return { parcel, valinta, features, reference: valinta ? null : ui.ctx?.reference || null };
    }

    function collectNotes(t) {
        if (!has(VIESTIT.vientiHuomiot)) return [];
        let notes = [];
        const alueet = t.parcel ? areasOf(t.parcel) : null;
        emit(VIESTIT.vientiHuomiot, { reference: t.reference, alueet, lisaa: (items) => { notes = items; } });
        return notes;
    }

    function openCard() {
        if (locked()) { showPaywall(); return; }
        card.open();
        render();
    }

    function close() {
        card.close();
        sync();
    }

    function render() {
        sync();
        if (!card.isOpen) return;
        const t = target();
        const notes = collectNotes(t);
        const hasParcel = Boolean(t.parcel);
        const rajatOk = hasParcel && !t.valinta;
        const kuviotOk = hasParcel && t.features.length > 0;
        const otsikko = !hasParcel ? T.huomioita : t.valinta ? T.valinta(t.features.length) : (ui.ctx?.label || t.reference || '');
        const box = (name, label, ok) => `<label class="${ok ? '' : 'vi-pois'}"><input type="checkbox" name="${name}"${ok && ui.mukaan[name] ? ' checked' : ''}${ok ? '' : ' disabled'}> ${esc(label)}</label>`;
        card.el.innerHTML = `${cardHeader({ title: T.otsikko, badge: kokeiluMerkki('vienti', T.kokeilu), closeLabel: T.sulje })}
            <div class="vi-body">
                <p class="vi-kohde">${esc(otsikko)}</p>
                ${hasParcel ? '' : `<p class="vi-teksti">${esc(T.eiKiinteistoa)}</p>`}
                <div class="vi-valinnat">
                    ${box('rajat', T.rajat, rajatOk)}
                    ${box('kuviot', T.kuviot(t.features.length), kuviotOk)}
                    ${has(VIESTIT.vientiHuomiot) ? box('huomiot', T.huomiot(notes.length), notes.length > 0) : ''}
                </div>
                <fieldset class="vi-muodot"><legend>${esc(T.muoto)}</legend>
                    ${Object.keys(MUODOT).map(m => `<label><input type="radio" name="muoto" value="${m}"${m === ui.muoto ? ' checked' : ''}> ${m === 'geojson' ? 'GeoJSON' : m.toUpperCase()}</label>`).join('')}
                </fieldset>
                <p class="vi-pieni">${esc(T.ohjeet[ui.muoto])}</p>
                <button type="button" class="kortti-btn kortti-primary" data-vi="vie"${ui.busy ? ' disabled' : ''}>${esc(T.vie)}</button>
                ${notes.length ? `<p class="vi-pieni">${esc(T.yksityisyys)}</p>` : ''}
            </div>`;
    }

    async function vie() {
        const t = target();
        const notes = collectNotes(t);
        const mukaan = {
            rajat: ui.mukaan.rajat && Boolean(t.parcel) && !t.valinta,
            kuviot: ui.mukaan.kuviot && Boolean(t.parcel),
            huomiot: ui.mukaan.huomiot
        };
        const items = kokoa({ parcel: t.parcel, features: t.features, huomiot: notes, mukaan, nimet: { kuvio: T.kuvio } });
        if (!items.length) { showToast(T.valitseJotain); return; }
        const nimi = !t.parcel ? T.huomioita : t.valinta ? T.valinta(t.features.length) : (ui.ctx?.label || t.reference || 'Metsäinfo');
        // Tiedostonimeen kiinteistötunnus (kuten CSV:ssä), nimi vain jos tunnusta ei ole
        const tunnus = t.reference ? formatCadastralReference(t.reference) : t.parcel?.properties?.label;
        const file = tiedostonimi({ reference: tunnus, valinta: t.valinta && Boolean(t.parcel) }, ui.muoto);
        const text = sisalto(items, ui.muoto, nimi, T.kansiot);
        ui.busy = true;
        render();
        try {
            if (isNative()) await shareTextFile(file, text);
            else download(file, text, MUODOT[ui.muoto].mime);
        } catch (error) {
            console.error('Vienti epäonnistui:', error);
            showToast(T.epaonnistui);
        } finally {
            ui.busy = false;
            render();
        }
    }

    function download(file, text, mime) {
        const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
        const a = document.createElement('a');
        a.href = url;
        a.download = file;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    card.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return close();
        if (e.target.closest('[data-vi="vie"]')) vie();
    });
    card.el.addEventListener('change', (e) => {
        const el = e.target;
        if (el.name === 'muoto') { ui.muoto = el.value; render(); }
        else if (el.name in ui.mukaan) ui.mukaan[el.name] = el.checked;
    });

    on(VIESTIT.yhteenveto, (ctx) => { ui.ctx = ctx; if (card.isOpen) render(); }, { replay: true });
    on(VIESTIT.tyhjennys, () => { ui.ctx = null; if (card.isOpen) render(); });
    purchases.onChange(() => { if (locked() && card.isOpen) close(); });
}
