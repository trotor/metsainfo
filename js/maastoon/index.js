/**
 * Maastoon ilman verkkoa (#44, 4.2.0): avatun kiinteistön karttaruudut,
 * rajat ja kuviot laitteelle, jotta ne näkyvät metsässä ilman kenttää. Alue-
 * välilehdellä valmiin kokoinen ruutu pysyy näkyvän kartan keskellä ja sen alla
 * olevan kartan ruudut tallennetaan (ilman kuvioita).
 * Hinta-arvion kertaostossa (js/features.js 'maastoon'); jo tallennetut voi
 * avata ja poistaa myös lukittuna.
 * Suunnitelma: docs/plans/2026-12-03-maastoon-ilman-verkkoa-design.md
 *
 * Ruudut näytetään ydinsovelluksen koukulla (js/karttaruudut.js
 * setRuutuLahde) ja kiinteistö avataan viestillä VIESTIT.avaaTallennettu.
 */

import './maastoon.css';
import * as state from '../state.js';
import { CONFIG } from '../config.js';
import { on, emit, VIESTIT } from '../vayla.js';
import { getGeometryBounds3067 } from '../utils.js';
import { locale } from '../i18n.js';
import { isUnlocked, kokeiluMerkki } from '../features.js';
import { purchases } from '../platform/purchases.js';
import { setRuutuLahde } from '../karttaruudut.js';
import { showToast } from '../ui/location-ui.js';
import { createCard, cardHeader } from '../ui/kortti.js';
import { registerTool } from '../ui/tyokalut.js';
import { addHelpSection } from '../ui/ohje-osiot.js';
import { showPaywall } from '../ui/estimate.js';
import { mapFitOptions } from '../ui/panel.js';
import { isMobileLayout, isWideLayout, topInset } from '../ui/layout.js';
import { mapLeftEdge } from '../ui/panel.js';
import {
    TASOT, RUUTU_PX, ALUE_KOOT, nelio, sopivaZoom, laajenna, valit, ruutuAvaimet, avaimesta, ruutuUrl, ylempi, kattaa,
    arvio, liianIso, poistettavat, muotoileKoko, lataa, TilaLoppui, onTilaVirhe
} from './logiikka.js';
import * as varasto from './varasto.js';
import { T } from './teksti.js';

const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 6.5l5-2 6 2 5-2v13l-5 2-6-2-5 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v6M9.5 13l2.5 2.5 2.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locked = () => !isUnlocked('maastoon');
const pvm = (t) => new Date(t).toLocaleDateString(locale());
const RAJA_TYYLI = { interactive: false, color: '#1a3518', weight: 2, dashArray: '8 6', fill: false };

/** Tarkempi taso ylemmän tason ruudusta: osa suurennetaan koko ruuduksi. */
async function koosta(blob, osa) {
    const url = URL.createObjectURL(blob);
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = RUUTU_PX;
        canvas.getContext('2d').drawImage(img, osa.x, osa.y, osa.koko, osa.koko, 0, 0, RUUTU_PX, RUUTU_PX);
        return await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    } finally {
        URL.revokeObjectURL(url);
    }
}

export function startMaastoon() {
    addHelpSection({ id: 'maastoon', title: T.ohjeOsio.otsikko, html: T.ohjeOsio.html });

    const ui = {
        ctx: null, tasot: null, lataus: null, poistettava: null, viesti: null, tuettu: null,
        // tila: 'kiinteisto' | 'alue' | 'tallennetut'; koko: alueen sivu metreinä
        tila: null, koko: ALUE_KOOT[1], ruutu: null, naytetty: null, kuuntelee: false
    };
    const pohjat = Object.fromEntries(TASOT.map(t => [t, CONFIG.layers[t]]));

    varasto.tuettu().then(ok => {
        ui.tuettu = ok;
        if (card.isOpen) render();
        if (!ok) return;
        setRuutuLahde({
            tallessa: (avain, c) => kattaa(varasto.alueet(), avain, c),
            async hae(avain, c) {
                if (!kattaa(varasto.alueet(), avain, c)) return null;
                const p = ylempi(c);
                const blob = await varasto.ruutu(ruutuUrl(CONFIG.layers[avain], p || c));
                return blob && p ? koosta(blob, p.osa) : blob;
            }
        });
        // Jo piirretyt ruudut uudelleen, jotta tallennetut tulevat laitteelta
        state.map?.eachLayer(l => { if (l.options?.ruutuAvain) l.redraw(); });
    });

    const card = createCard({ id: 'maastoon', label: T.nappi, className: 'maastoon-kortti', onClose: () => close() });
    const tool = registerTool({
        id: 'maastoon', label: T.nappi, description: T.kuvaus, icon: ICON, order: 65,
        onSelect: () => openCard(), onStop: () => close(),
        // Jo tallennetut voi avata lukittunakin
        locked: () => locked() && varasto.alueet().length === 0
    });
    const sync = () => tool.setStatus({ active: card.isOpen || Boolean(ui.lataus), cardOpen: card.isOpen, detail: ui.lataus ? `${ui.lataus.valmiit}/${ui.lataus.yhteensa}` : '' });

    /** Avoin kiinteistö tallennettavaksi, tai null. */
    function kohde() {
        const c = ui.ctx;
        if (!c?.parcel || c.parcel.properties?.valinta || !c.reference) return null;
        const parcels = c.parcel.parts || [c.parcel];
        const laatikot = parcels.filter(p => p.geometry).map(p => laajenna(getGeometryBounds3067(p.geometry)));
        return { id: c.reference, nimi: c.label || c.reference, tiedot: { parcels, features: c.features || [] }, laatikot };
    }

    /* ---------- Alueen ruutu kartalla ---------- */

    const crs = () => state.map.options.crs;

    /** Kartan osa, jota kortti (ja mobiilissa hakupalkki) ei peitä, säiliön pikseleinä. */
    function vapaaAlue() {
        const mr = state.map.getContainer().getBoundingClientRect();
        let r = { left: 0, top: isMobileLayout() ? Math.max(0, topInset() - mr.top) : 0, right: mr.width, bottom: mr.height };
        if (isWideLayout()) {
            r.left = Math.max(0, mapLeftEdge() - mr.left); // kortti on paneelin vieressä (#47)
        } else if (card.isOpen) {
            const k = card.el.getBoundingClientRect();
            const ylla = { ...r, bottom: Math.max(r.top, Math.min(r.bottom, k.top - mr.top)) };
            const vasen = { ...r, right: Math.max(r.left, Math.min(r.right, k.left - mr.left)) };
            const ala = (a) => (a.right - a.left) * (a.bottom - a.top);
            r = ala(vasen) > ala(ylla) ? vasen : ylla;
        }
        return r;
    }
    const keski = (r) => L.point((r.left + r.right) / 2, (r.top + r.bottom) / 2);

    /** Ruudun alue nyt (EPSG:3067). */
    function alueNyt() {
        const p = crs().project(state.map.containerPointToLatLng(keski(vapaaAlue())));
        return nelio([p.x, p.y], ui.koko);
    }

    const kulmat = (b) => [[b.minX, b.minY], [b.maxX, b.minY], [b.maxX, b.maxY], [b.minX, b.maxY]]
        .map(([x, y]) => crs().unproject(L.point(x, y)));

    /**
     * Ruutu kartan päällä omana elementtinään (Leafletin viiva leikkautuisi
     * raahatessa): pysyy vapaan alueen keskellä, latauksen ajan ladattavan
     * alueen kohdalla.
     */
    function piirraRuutu() {
        if (!state.map || !card.isOpen || ui.tila !== 'alue' || ui.tuettu === false) {
            ui.ruutu?.remove();
            ui.ruutu = null;
            return;
        }
        if (!ui.ruutu) {
            ui.ruutu = document.createElement('div');
            ui.ruutu.className = 'ma-ruutu';
            ui.ruutu.setAttribute('aria-hidden', 'true');
            state.map.getContainer().appendChild(ui.ruutu);
        }
        let x, y, w, h;
        const kiintea = ui.lataus?.kohde.alue && ui.lataus.kohde.laatikot[0];
        if (kiintea) {
            const [a, , c] = kulmat(kiintea).map(ll => state.map.latLngToContainerPoint(ll));
            x = Math.min(a.x, c.x); y = Math.min(a.y, c.y); w = Math.abs(c.x - a.x); h = Math.abs(c.y - a.y);
        } else {
            const k = keski(vapaaAlue());
            w = h = ui.koko * crs().scale(state.map.getZoom());
            x = k.x - w / 2; y = k.y - h / 2;
        }
        Object.assign(ui.ruutu.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    }

    /** Zoomaa niin, että ruutu mahtuu näkyviin; keskipiste (EPSG:3067 [x, y]) ruudun keskelle. */
    function sovitaAlue(keskipiste = null) {
        const map = state.map;
        if (!map) return;
        const r = vapaaAlue();
        const z = sopivaZoom(ui.koko, Math.min(r.right - r.left, r.bottom - r.top));
        const b = keski(r);
        const p = keskipiste ? crs().unproject(L.point(keskipiste[0], keskipiste[1])) : map.containerPointToLatLng(b);
        const c = map.getSize().divideBy(2);
        map.setView(map.unproject(map.project(p, z).add(c.subtract(b)), z), z, { animate: false });
        piirraRuutu();
    }

    function alueKohde() {
        const km = ui.koko / 1000;
        return { id: `alue-${Date.now()}`, nimi: T.alueNimi(km), tiedot: null, laatikot: [alueNyt()], alue: true };
    }

    /** Avatun tallennetun alueen raja kartalla, kunnes kortti avataan uudelleen. */
    function naytaAlue(a) {
        close();
        ui.naytetty?.remove();
        ui.naytetty = L.polygon(kulmat(a.osat[0]), RAJA_TYYLI).addTo(state.map);
        state.map.fitBounds(ui.naytetty.getBounds(), mapFitOptions());
    }

    /** Oletuksena kartalla näkyvä pohjakartta. */
    function oletusTasot() {
        const nakyva = TASOT.find(t => {
            let on = false;
            state.map?.eachLayer(l => { if (l.options?.ruutuAvain === t) on = true; });
            return on;
        });
        return [nakyva || 'peruskartta'];
    }

    function openCard() {
        if (locked() && !varasto.alueet().length) { showPaywall(); return; }
        ui.tasot ??= oletusTasot();
        ui.viesti = null;
        ui.naytetty?.remove();
        ui.naytetty = null;
        if (!ui.lataus) ui.tila = locked() ? 'tallennetut' : kohde() ? 'kiinteisto' : 'alue';
        if (!ui.kuuntelee && state.map) {
            ui.kuuntelee = true;
            state.map.on('move zoom zoomend moveend resize', () => { if (ui.ruutu) piirraRuutu(); });
        }
        card.open();
        render();
        if (ui.tila === 'alue' && !ui.lataus) sovitaAlue();
    }

    function close() {
        ui.poistettava = null;
        card.close();
        piirraRuutu();
        sync();
    }

    function vaihdaTila(tila) {
        if (ui.lataus || tila === ui.tila) return;
        ui.tila = tila;
        ui.viesti = null;
        ui.poistettava = null;
        render();
        if (tila === 'alue') {
            const k = kohde();
            const b = k && k.laatikot.length ? k.laatikot.reduce((a, x) => ({
                minX: Math.min(a.minX, x.minX), minY: Math.min(a.minY, x.minY), maxX: Math.max(a.maxX, x.maxX), maxY: Math.max(a.maxY, x.maxY)
            })) : null;
            sovitaAlue(b ? [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2] : null);
        }
    }

    /* ---------- Tallennus ---------- */

    /** k: { id, nimi, laatikot, tiedot ({ parcels, features } tai null), alue? } */
    async function tallenna(k) {
        if (locked()) { showPaywall(); return; }
        if (!k || ui.lataus || !ui.tasot.length || !ui.tuettu) return;
        const tasot = [...ui.tasot];
        const a = arvio(k.laatikot, tasot);
        if (liianIso(a)) return;
        const vapaa = await varasto.vapaaTila();
        if (vapaa != null && vapaa < a.tavut * 1.2) { ui.viesti = T.eiTilaa; render(); return; }
        varasto.pyydaPysyva();

        const avaimet = ruutuAvaimet(valit(k.laatikot)).map(avaimesta);
        const urls = tasot.flatMap(t => avaimet.map(c => ruutuUrl(CONFIG.layers[t], c)));
        const ohjain = new AbortController();
        ui.lataus = { valmiit: 0, yhteensa: urls.length, ohjain, kohde: k };
        ui.viesti = null;
        render();
        let valmis = false;
        try {
            const tulos = await lataa(urls, {
                tallenna: varasto.tallennaRuutu,
                signal: ohjain.signal,
                onEdistys: ({ valmiit, puuttuu }) => {
                    ui.lataus.valmiit = valmiit + puuttuu;
                    renderEdistys();
                }
            });
            if (tulos.keskeytetty) { ui.viesti = T.keskeytetty; return; }
            if (k.tiedot) await varasto.tallennaTiedot(k.id, k.tiedot);
            const vanha = varasto.alueet().find(x => x.id === k.id);
            varasto.lisaaAlue({
                id: k.id, nimi: k.nimi, tallennettu: Date.now(), osat: k.laatikot, ...(k.alue ? { alue: true } : {}),
                // Päivitys ei pudota aiemmin tallennettua tasoa: sen ruudut ovat yhä laitteella
                tasot: [...new Set([...(vanha?.tasot || []), ...tasot])],
                ruutuja: urls.length, puuttuu: tulos.puuttuu,
                // Vanhan tason osuus arvioidaan, jos sitä ei ladattu uudelleen
                tavut: tulos.tavut + (vanha?.tasot.length ? Math.round((vanha.tavut || 0) * vanha.tasot.filter(t => !tasot.includes(t)).length / vanha.tasot.length) : 0)
            });
            valmis = true;
            ui.viesti = tulos.puuttuu ? T.puuttuu(tulos.puuttuu) : k.alue ? T.alueValmis : T.valmis;
            state.map?.eachLayer(l => { if (l.options?.ruutuAvain) l.redraw(); });
        } catch (error) {
            console.error('Maastoon tallennus epäonnistui:', error);
            ui.viesti = error instanceof TilaLoppui && onTilaVirhe(error.cause) ? T.eiTilaa : T.epaonnistui;
        } finally {
            // Keskeytetty tai epäonnistunut: pois ruudut, joita mikään tallennettu alue ei käytä
            if (!valmis) {
                const kesken = { id: '\u0000lataus', tasot: tasot, osat: k.laatikot };
                varasto.poistaRuudut(poistettavat(kesken, varasto.alueet(), pohjat)).catch(() => {});
            }
            ui.lataus = null;
            render();
            // Kortti suljettiin latauksen ajaksi: tulos ilmoituksena
            if (!card.isOpen && ui.viesti) showToast(ui.viesti);
        }
    }

    async function avaa(id) {
        const alue = varasto.alueet().find(a => a.id === id);
        if (alue?.alue) { naytaAlue(alue); return; }
        let tiedot = null;
        try { tiedot = await varasto.tiedot(id); } catch { /* ei välimuistia */ }
        if (!tiedot?.parcels?.length) {
            // Selain on poistanut tallennuksen, hakemisto jäi
            varasto.poistaAlueHakemistosta(id);
            showToast(T.tiedotPuuttuvat);
            render();
            return;
        }
        close();
        emit(VIESTIT.avaaTallennettu, tiedot);
    }

    async function poista(id) {
        const kaikki = varasto.alueet();
        const alue = kaikki.find(a => a.id === id);
        if (!alue) return;
        try {
            await varasto.poista(id, poistettavat(alue, kaikki, pohjat));
        } catch (error) {
            console.error('Poisto epäonnistui:', error);
            varasto.poistaAlueHakemistosta(id);
        }
        ui.poistettava = null;
        showToast(T.poistettu);
        state.map?.eachLayer(l => { if (l.options?.ruutuAvain) l.redraw(); });
        render();
    }

    /* ---------- Kortti ---------- */

    function valilehdetHtml() {
        const n = varasto.alueet().length;
        const tab = (tila, nimi) => `<button type="button" role="tab" class="ma-tab" data-ma="tila" data-tila="${tila}" aria-selected="${ui.tila === tila}"${ui.lataus && ui.tila !== tila ? ' disabled' : ''}>${esc(nimi)}</button>`;
        return `<div class="ma-valilehdet" role="tablist" aria-label="${esc(T.valilehdet)}">
            ${tab('kiinteisto', T.kiinteisto)}${tab('alue', T.alue)}${tab('tallennetut', T.tallennetutLkm(n))}</div>`;
    }

    function edistysHtml() {
        const { valmiit, yhteensa, kohde: k } = ui.lataus;
        return `<p class="ma-kohde">${esc(k.nimi)}</p>
            <p class="ma-teksti" data-ma-edistys>${esc(T.ladataan(valmiit, yhteensa))}</p>
            <progress class="ma-palkki" max="${yhteensa}" value="${valmiit}"></progress>
            <button type="button" class="kortti-btn" data-ma="keskeyta">${esc(T.keskeyta)}</button>`;
    }

    /** Karttavalinnat, arvio ja tallennusnappi laatikoille. */
    function tasotHtml(laatikot, nappi, toiminto) {
        const loc = locale();
        const a = arvio(laatikot, ui.tasot);
        const iso = liianIso(a);
        const rivit = TASOT.map(t => `<label><input type="checkbox" name="taso" value="${t}"${ui.tasot.includes(t) ? ' checked' : ''}> ${esc(T.tasoNimet[t])}
            <span class="ma-pieni">${esc(muotoileKoko(arvio(laatikot, [t]).tavut, loc))}</span></label>`).join('');
        const huomio = !ui.tasot.length ? T.valitseTaso : iso ? T.liianIso : T.arvio(a.yhteensa, muotoileKoko(a.tavut, loc));
        return `<fieldset class="ma-tasot"><legend>${esc(T.tasot)}</legend>${rivit}</fieldset>
            <p class="${iso || !ui.tasot.length ? 'ma-varoitus' : 'ma-pieni'}">${esc(huomio)}</p>
            <button type="button" class="kortti-btn kortti-primary" data-ma="${toiminto}"${iso || !ui.tasot.length ? ' disabled' : ''}>${esc(nappi)}</button>`;
    }

    function kiinteistoHtml() {
        if (ui.ctx?.parcel?.properties?.valinta) return `<p class="ma-teksti">${esc(T.eiValinta)}</p>`;
        const k = kohde();
        if (!k) return `<p class="ma-teksti">${esc(T.avaaKiinteisto)}</p>`;
        const vanha = varasto.alueet().find(a => a.id === k.id);
        return `<p class="ma-kohde">${esc(k.nimi)}</p>
            ${vanha ? `<p class="ma-pieni">${esc(T.tallennettu(pvm(vanha.tallennettu)))}</p>` : ''}
            ${tasotHtml(k.laatikot, vanha ? T.paivita : T.tallenna, 'tallenna')}`;
    }

    function alueHtml() {
        const koot = ALUE_KOOT.map(m => `<button type="button" class="ma-koko" data-ma="koko" data-koko="${m}" aria-pressed="${ui.koko === m}">${esc(T.kokoNimi(m / 1000))}</button>`).join('');
        const laatikko = state.map ? alueNyt() : nelio([0, 0], ui.koko);
        return `<p class="ma-teksti">${esc(T.alueOhje)}</p>
            <div class="ma-koot" role="group" aria-label="${esc(T.koko)}">${koot}</div>
            ${tasotHtml([laatikko], T.tallennaAlue, 'tallennaAlue')}
            <p class="ma-pieni">${esc(T.alueHuom)}</p>`;
    }

    function tallennusHtml() {
        if (ui.lataus) return edistysHtml();
        return ui.tila === 'alue' ? alueHtml() : kiinteistoHtml();
    }

    function listaHtml() {
        const lista = varasto.alueet().slice().sort((x, y) => y.tallennettu - x.tallennettu);
        if (!lista.length) return `<p class="ma-pieni">${esc(T.eiTallennettuja)}</p>`;
        const loc = locale();
        const yhteensa = lista.reduce((s, a) => s + (a.tavut || 0), 0);
        return `<ul class="ma-lista">${lista.map(a => `<li>
                <div class="ma-rivi"><strong>${esc(a.nimi)}</strong>
                <span class="ma-pieni">${esc(T.tallennettu(pvm(a.tallennettu)))} · ${esc(T.kuvaukset(a.tasot.map(t => T.tasoNimet[t] || t)))} · ${esc(muotoileKoko(a.tavut || 0, loc))}</span>
                ${a.puuttuu ? `<span class="ma-varoitus">${esc(T.puuttuu(a.puuttuu))}</span>` : ''}</div>
                <div class="ma-napit">
                    <button type="button" class="kortti-btn" data-ma="avaa" data-id="${esc(a.id)}">${esc(T.avaa)}</button>
                    <button type="button" class="kortti-btn${ui.poistettava === a.id ? ' ma-vaara' : ''}" data-ma="poista" data-id="${esc(a.id)}">${esc(ui.poistettava === a.id ? T.poistaVarmasti : T.poista)}</button>
                </div></li>`).join('')}</ul>
            <p class="ma-pieni">${esc(T.kaytossa(muotoileKoko(yhteensa, loc)))}</p>`;
    }

    function render() {
        sync();
        if (!card.isOpen) return;
        const tuettu = ui.tuettu !== false;
        const lista = ui.tila === 'tallennetut';
        card.el.innerHTML = `${cardHeader({ title: T.otsikko, badge: kokeiluMerkki('maastoon', T.kokeilu), closeLabel: T.sulje })}
            <div class="ma-body">
                ${tuettu ? valilehdetHtml() : ''}
                ${!tuettu ? `<p class="ma-teksti">${esc(T.eiTuettu)}</p>` : lista ? '' : tallennusHtml()}
                ${ui.viesti ? `<p class="ma-viesti" role="status">${esc(ui.viesti)}</p>` : ''}
                ${tuettu && lista ? `<h3 class="ma-otsikko">${esc(T.tallennetut)}</h3>${listaHtml()}` : ''}
                ${lista || !tuettu ? `<p class="ma-pieni">${esc(T.huom)}</p>` : ''}
            </div>`;
        piirraRuutu();
    }

    /** Edistyminen ilman koko kortin uudelleenpiirtoa (napit eivät välky). */
    function renderEdistys() {
        sync();
        if (!card.isOpen || !ui.lataus) return;
        const teksti = card.el.querySelector('[data-ma-edistys]');
        const palkki = card.el.querySelector('.ma-palkki');
        if (teksti) teksti.textContent = T.ladataan(ui.lataus.valmiit, ui.lataus.yhteensa);
        if (palkki) palkki.value = ui.lataus.valmiit;
    }

    card.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return close();
        const btn = e.target.closest('[data-ma]');
        if (!btn) return;
        const id = btn.dataset.id;
        const action = btn.dataset.ma;
        if (action === 'tallenna') tallenna(kohde());
        else if (action === 'tallennaAlue') tallenna(alueKohde());
        else if (action === 'tila') vaihdaTila(btn.dataset.tila);
        else if (action === 'koko') {
            ui.koko = Number(btn.dataset.koko);
            ui.viesti = null;
            render();
            sovitaAlue();
        }
        else if (action === 'keskeyta') ui.lataus?.ohjain.abort();
        else if (action === 'avaa') avaa(id);
        else if (action === 'poista') {
            if (ui.poistettava === id) poista(id);
            else { ui.poistettava = id; render(); }
        }
    });
    card.el.addEventListener('change', (e) => {
        if (e.target.name !== 'taso') return;
        ui.tasot = TASOT.filter(t => card.el.querySelector(`input[name="taso"][value="${t}"]`)?.checked);
        ui.viesti = null;
        render();
    });

    on(VIESTIT.yhteenveto, (ctx) => { ui.ctx = ctx; if (card.isOpen && !ui.lataus) render(); }, { replay: true });
    on(VIESTIT.tyhjennys, () => { ui.ctx = null; if (card.isOpen && !ui.lataus) render(); });
    purchases.onChange(() => { if (card.isOpen) render(); });
}
