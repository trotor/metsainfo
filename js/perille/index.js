/**
 * Vie perille (kokeilu, #40): matka, ilmansuunta ja kompassinuoli omasta
 * sijainnista kohteeseen (huomio, kuvio tai kartalta napautettu kohta),
 * katkoviiva kartalla. Hinta-arvion kertaostossa (js/features.js 'perille').
 * Vain kokeilubuildissa (VITE_KOKEILU=1, dynaaminen import app.js:ssä).
 * Suunnitelma: docs/plans/2026-12-03-maastotyokalut-design.md
 *
 * Kohteen voi antaa toinen toiminto viestillä VIESTIT.viePerille
 * ({ point: [x, y] EPSG:3067, nimi }); kuvion tietoihin nappi lisätään täältä.
 * Erantoa ei korjata (kuten sovelluksen kulkusuuntanuolessa): ohje kertoo sen.
 */

import './perille.css';
import * as state from '../state.js';
import { on, VIESTIT } from '../vayla.js';
import { coordsEPSG3067ToLatLng } from '../utils.js';
import { locale } from '../i18n.js';
import { isUnlocked, kokeiluMerkki } from '../features.js';
import { purchases } from '../platform/purchases.js';
import { compassSupported, requestCompassPermission, watchCompass } from '../platform/compass.js';
import { isStale } from '../location/logic.js';
import { onPositionChange, requestLocation, showToast } from '../ui/location-ui.js';
import { isMobileLayout } from '../ui/layout.js';
import { createCard, cardHeader } from '../ui/kortti.js';
import { registerTool } from '../ui/tyokalut.js';
import { addHelpSection } from '../ui/ohje-osiot.js';
import { showPaywall } from '../ui/estimate.js';
import { etaisyys, suunta, ilmansuunta, perilla, nuolenKulma, sisapiste, muotoileMatka } from './logiikka.js';
import { T } from './teksti.js';

const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 5.5l3 8.5-3-1.8-3 1.8z" fill="currentColor"/></svg>';
const NUOLI = '<svg class="pe-nuoli" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="2" opacity=".35"/><path d="M32 6l14 40-14-8-14 8z" fill="currentColor"/></svg>';
const LOCATE_TIMEOUT_MS = 20000;
const VARI = '#b91c1c';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locked = () => !isUnlocked('perille');
const wgs = (p) => proj4('EPSG:3067', 'WGS84', p);

export function startPerille() {
    addHelpSection({ id: 'perille', title: T.ohjeOsio.otsikko, html: T.ohjeOsio.html, kokeilu: true });

    const ui = {
        target: null,       // { point: [x, y], nimi }
        pos: null,          // { lon, lat, accuracy, timestamp }
        heading: null,      // kompassi, asteet
        tapping: false,
        status: 'idle',     // idle | locating | ok | nolocation
        ctx: null
    };
    let offPos = null;
    let offCompass = null;
    let locateTimer = null;

    const line = L.polyline([], { color: VARI, weight: 3, dashArray: '8 6', interactive: false });
    const marker = L.marker([0, 0], {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'pe-kohdemerkki', iconSize: [20, 20], iconAnchor: [10, 10] })
    });

    // Kortin sulku (× tai toinen kortti) pienentää opastuksen siruksi; Lopeta lopettaa sen
    const card = createCard({ id: 'perille', label: T.nappi, className: 'perille-kortti', onClose: () => pause(), notifyHidden: true });
    const tool = registerTool({
        id: 'perille', label: T.nappi, description: T.kuvaus, icon: ICON, order: 44,
        onSelect: () => openCard(), onStop: () => stop(), locked
    });

    /* ---------- Laskenta ---------- */

    function guidance() {
        if (!ui.target || !ui.pos) return null;
        const from = [ui.pos.lon, ui.pos.lat];
        const to = wgs(ui.target.point);
        const m = etaisyys(from, to);
        const d = suunta(from, to);
        return { m, d, arrived: perilla(m, ui.pos.accuracy) };
    }

    const sync = () => {
        const g = guidance();
        tool.setStatus({
            active: card.isOpen || Boolean(ui.target) || ui.tapping,
            cardOpen: card.isOpen,
            detail: g ? (g.arrived ? T.perilla : muotoileMatka(g.m, locale())) : ''
        });
    };

    /* ---------- Sijainti ja kompassi ---------- */

    function startTracking() {
        if (!offPos) {
            requestLocation();
            if (ui.status !== 'ok') ui.status = 'locating';
            clearTimeout(locateTimer);
            locateTimer = setTimeout(() => {
                if (ui.status === 'locating') { ui.status = 'nolocation'; render(); }
            }, LOCATE_TIMEOUT_MS);
            offPos = onPositionChange((pos) => {
                if (!pos) return; // paikannus lopetettiin: viimeisin sijainti jää
                // Vanhakin sijainti kelpaa (paikallaan oleva laite ei päivitä); kortti kertoo iän
                ui.pos = pos;
                ui.status = 'ok';
                clearTimeout(locateTimer);
                update();
            });
        }
        // Kompassi: iOS vaatii luvan napautuksen yhteydessä (tämä kutsutaan napautuksesta)
        if (!offCompass && compassSupported()) {
            requestCompassPermission().then((ok) => {
                if (!ok || offCompass || !ui.target) return;
                let last = 0;
                offCompass = watchCompass((h) => {
                    const now = Date.now();
                    if (now - last < 100) return; // harvennus: nuoli ei nyi
                    last = now;
                    const first = ui.heading == null;
                    ui.heading = h;
                    if (first) updateLive(); else updateArrow();
                });
            });
        }
    }

    function stopTracking() {
        offPos?.(); offPos = null;
        offCompass?.(); offCompass = null;
        clearTimeout(locateTimer);
        ui.heading = null;
        ui.status = 'idle';
    }

    /* ---------- Napautustila ---------- */

    function onMapTap(e) {
        if (!ui.tapping) return;
        const p = proj4('WGS84', 'EPSG:3067', [e.latlng.lng, e.latlng.lat]);
        setTarget({ point: p, nimi: T.kohdeKartalta });
    }

    function startTap() {
        if (ui.tapping) return;
        ui.tapping = true;
        state.map.getContainer().classList.add('pe-napautus');
        state.map.on('click', onMapTap);
    }

    function stopTap() {
        if (!ui.tapping) return;
        ui.tapping = false;
        state.map.getContainer().classList.remove('pe-napautus');
        state.map.off('click', onMapTap);
    }

    /* ---------- Kohde ---------- */

    function setTarget(target) {
        if (locked()) { showPaywall(); return; }
        if (!target?.point) return;
        stopTap();
        ui.target = target;
        if (!card.isOpen) card.open();
        startTracking();
        drawMap();
        render();
    }

    function drawMap() {
        if (!ui.target) { line.remove(); marker.remove(); return; }
        const to = coordsEPSG3067ToLatLng(ui.target.point);
        marker.setLatLng(to).addTo(state.map);
        if (ui.pos) line.setLatLngs([L.latLng(ui.pos.lat, ui.pos.lon), to]).addTo(state.map);
        else line.remove();
    }

    /* ---------- Kortti ---------- */

    function openCard() {
        if (locked()) { showPaywall(); return; }
        card.open();
        if (!ui.target) startTap();
        else startTracking();
        render();
    }

    /** Kortti kiinni: kohde ja opastus jäävät, siru näyttää matkan. */
    function pause() {
        stopTap();
        card.close();
        if (!ui.target) stopTracking();
        sync();
    }

    function stop() {
        stopTap();
        stopTracking();
        ui.target = null;
        ui.pos = null;
        card.close();
        drawMap();
        sync();
    }

    function guideHtml() {
        if (ui.status === 'nolocation' && !ui.pos) {
            return `<p class="pe-teksti">${esc(T.eiSijaintia)}</p><button type="button" class="kortti-btn" data-pe="yrita">${esc(T.yrita)}</button>`;
        }
        if (!ui.pos) return `<p class="pe-teksti">${esc(T.haetaanSijaintia)}</p>`;
        return `<div class="pe-opas">${NUOLI}<div><div class="pe-matka" data-pe-matka></div><div class="pe-suunta" data-pe-suunta></div></div></div>
            <p class="pe-pieni" data-pe-tila></p>`;
    }

    function render() {
        sync();
        if (!card.isOpen) return;
        const body = ui.target
            ? `<p class="pe-kohde">${esc(ui.target.nimi)}</p>${guideHtml()}
               <div class="pe-napit">
                   <button type="button" class="kortti-btn" data-pe="vaihda">${esc(T.vaihda)}</button>
                   <button type="button" class="kortti-btn" data-pe="lopeta">${esc(T.lopeta)}</button>
               </div>
               <p class="pe-pieni">${esc(T.huom)}</p>`
            : `<p class="pe-teksti">${esc(T.valitse)}</p>`;
        card.el.innerHTML = `${cardHeader({ title: T.otsikko, badge: kokeiluMerkki('perille', T.kokeilu), closeLabel: T.sulje })}
            <div class="pe-body">${body}</div>`;
        updateLive();
    }

    /** Päivittää vain muuttuvat luvut ja nuolen (ei koko korttia joka sijainnilla). */
    function updateLive() {
        const g = guidance();
        const el = card.el;
        const matka = el.querySelector('[data-pe-matka]');
        if (!g || !matka) return;
        if (g.arrived) {
            matka.innerHTML = `<span class="pe-perilla">${esc(T.perilla)}</span>`;
            el.querySelector('[data-pe-suunta]').textContent = '';
        } else {
            matka.textContent = muotoileMatka(g.m, locale());
            el.querySelector('[data-pe-suunta]').textContent = `${T.suunnat[ilmansuunta(g.d)]} · ${Math.round(g.d)}°`;
        }
        const acc = ui.pos.accuracy ? T.tarkkuus(Math.round(ui.pos.accuracy)) : '';
        const vanha = isStale(ui.pos.timestamp, Date.now()) ? T.vanhaSijainti : '';
        el.querySelector('[data-pe-tila]').textContent = [vanha, acc, ui.heading == null ? T.pohjoinenYlhaalla : T.kompassilla].filter(Boolean).join(' · ');
        updateArrow();
    }

    function updateArrow() {
        const g = guidance();
        const arrow = card.el.querySelector('.pe-nuoli');
        if (!g || !arrow) return;
        arrow.style.visibility = g.arrived ? 'hidden' : '';
        arrow.style.transform = `rotate(${nuolenKulma(g.d, ui.heading)}deg)`;
    }

    function update() {
        drawMap();
        if (card.isOpen && !card.el.querySelector('[data-pe-matka]')) render();
        else { updateLive(); sync(); }
    }

    card.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return pause();
        const action = e.target.closest('[data-pe]')?.dataset.pe;
        if (action === 'lopeta') stop();
        else if (action === 'vaihda') {
            ui.target = null;
            drawMap();
            startTap();
            if (isMobileLayout()) {
                // Kartta näkyviin; siru tuo kortin takaisin
                card.close();
                showToast(T.napautaKohde, 4000);
            }
            render();
        } else if (action === 'yrita') {
            stopTracking();
            startTracking();
            render();
        }
    });

    /* ---------- Kuvion tiedot: Vie perille -nappi ---------- */

    function decorateStands() {
        const content = ui.ctx?.content;
        if (!content?.isConnected) return;
        content.querySelectorAll('.pe-lisa').forEach(el => el.remove());
        content.querySelectorAll('.stand-item').forEach(itemEl => {
            const i = Number(itemEl.dataset.index);
            const f = ui.ctx.features?.[i];
            const details = itemEl.querySelector('.stand-details');
            if (!f?.geometry || !details) return;
            const div = document.createElement('div');
            div.className = 'detail-group pe-lisa';
            div.innerHTML = `<button type="button" class="kortti-btn pe-lisa-nappi">${esc(T.nappi)}</button>`;
            div.querySelector('button').addEventListener('click', (e) => {
                e.stopPropagation();
                const point = sisapiste(f.geometry);
                if (point) setTarget({ point, nimi: T.kuvio(f.properties?.STANDNUMBER ?? '–') });
            });
            const footer = details.querySelector('.detail-footer');
            if (footer) footer.before(div); else details.appendChild(div);
        });
    }

    /* ---------- Viestit ---------- */

    on(VIESTIT.viePerille, (target) => setTarget(target));
    on(VIESTIT.yhteenveto, (ctx) => { ui.ctx = ctx; decorateStands(); }, { replay: true });
    on(VIESTIT.tyhjennys, () => { ui.ctx = null; });
    purchases.onChange(() => { if (locked() && (card.isOpen || ui.target)) stop(); });
}
