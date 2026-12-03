/**
 * Mittaa kartalta (kokeilu, #41): matka, pinta-ala ja ympärysmitta
 * karttanapautuksista tai omasta sijainnista. Hinta-arvion kertaostossa,
 * verkkoversiossa maksuton (js/features.js 'mittaus'). Vain kokeilubuildissa
 * (VITE_KOKEILU=1, dynaaminen import app.js:ssä).
 * Suunnitelma: docs/plans/2026-12-03-maastotyokalut-design.md
 *
 * Mittaus säilyy, kun kortti suljetaan (siru tuo sen takaisin), ja poistuu,
 * kun työkalu lopetetaan. Mitään ei tallenneta.
 */

import './mittaus.css';
import * as state from '../state.js';
import { coordsEPSG3067ToLatLng } from '../utils.js';
import { locale } from '../i18n.js';
import { isUnlocked, kokeiluMerkki } from '../features.js';
import { purchases } from '../platform/purchases.js';
import { isStale } from '../location/logic.js';
import { showToast, onPositionChange, requestLocation } from '../ui/location-ui.js';
import { createCard, cardHeader } from '../ui/kortti.js';
import { registerTool } from '../ui/tyokalut.js';
import { addHelpSection } from '../ui/ohje-osiot.js';
import { showPaywall } from '../ui/estimate.js';
import { pituus, ymparys, pintaAla, leikkaaItseaan, muotoileMatka, muotoileAla } from './logiikka.js';
import { T } from './teksti.js';

const ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3.5 15.5l12-12 5 5-12 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const LOCATE_TIMEOUT_MS = 15000;
const VARI = '#b45309';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const locked = () => !isUnlocked('mittaus');
const toPoint = (latlng) => proj4('WGS84', 'EPSG:3067', [latlng.lng, latlng.lat]);
const toLatLng = (p) => coordsEPSG3067ToLatLng(p);

export function startMittaus() {
    addHelpSection({ id: 'mittaus', title: T.ohjeOsio.otsikko, html: T.ohjeOsio.html, kokeilu: true });

    const ui = { points: [], tapping: false, locating: false, accuracy: null };
    let stopLocating = null;

    const line = L.polyline([], { color: VARI, weight: 3, dashArray: '6 5', interactive: false });
    const area = L.polygon([], { color: VARI, weight: 0, fillColor: VARI, fillOpacity: 0.15, interactive: false });
    const dots = L.layerGroup();

    // notifyHidden: napautustila päättyy myös, kun toinen kortti avautuu kortin ollessa kiinni
    const card = createCard({ id: 'mittaus', label: T.nappi, className: 'mittaus-kortti', onClose: () => pause(), notifyHidden: true });
    const tool = registerTool({
        id: 'mittaus', label: T.nappi, description: T.kuvaus, icon: ICON, order: 45,
        onSelect: () => openCard(), onStop: () => stop(), locked
    });

    function detail() {
        const n = ui.points.length;
        if (n >= 3) return muotoileAla(pintaAla(ui.points), locale());
        if (n >= 2) return muotoileMatka(pituus(ui.points), locale());
        return '';
    }

    const sync = () => tool.setStatus({ active: card.isOpen || ui.points.length > 0, cardOpen: card.isOpen, detail: detail() });

    /* ---------- Napautustila ---------- */

    function onMapTap(e) {
        if (!ui.tapping) return;
        addPoint(toPoint(e.latlng));
    }

    function startTap() {
        if (ui.tapping) return;
        ui.tapping = true;
        state.map.getContainer().classList.add('mi-napautus');
        state.map.on('click', onMapTap);
    }

    function stopTap() {
        if (!ui.tapping) return;
        ui.tapping = false;
        state.map.getContainer().classList.remove('mi-napautus');
        state.map.off('click', onMapTap);
    }

    /* ---------- Pisteet ja kartta ---------- */

    function addPoint(p, accuracy = null) {
        ui.points.push(p);
        ui.accuracy = accuracy;
        draw();
        render();
    }

    function draw() {
        const latlngs = ui.points.map(toLatLng);
        dots.clearLayers();
        latlngs.forEach(ll => L.circleMarker(ll, { radius: 5, color: VARI, weight: 3, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(dots));
        line.setLatLngs(ui.points.length >= 3 ? [...latlngs, latlngs[0]] : latlngs);
        area.setLatLngs(ui.points.length >= 3 ? latlngs : []);
        if (ui.points.length) {
            area.addTo(state.map);
            line.addTo(state.map);
            dots.addTo(state.map);
        } else {
            area.remove(); line.remove(); dots.remove();
        }
    }

    /* ---------- Oma sijainti pisteeksi ---------- */

    function locate() {
        stopLocate();
        ui.locating = true;
        render();
        requestLocation();
        let done = false;
        let off = null;
        const timer = setTimeout(() => {
            if (!ui.locating) return;
            stopLocate();
            showToast(T.eiSijaintia);
            render();
        }, LOCATE_TIMEOUT_MS);
        stopLocating = () => { done = true; clearTimeout(timer); off?.(); off = null; };
        off = onPositionChange((pos) => {
            // Vanha (välimuistin) sijainti ei kelpaa kulmapisteeksi
            if (done || !ui.locating || !pos || isStale(pos.timestamp, Date.now())) return;
            done = true;
            const p = proj4('WGS84', 'EPSG:3067', [pos.lon, pos.lat]);
            queueMicrotask(() => {
                stopLocate();
                addPoint(p, pos.accuracy ? Math.round(pos.accuracy) : null);
            });
        });
    }

    function stopLocate() {
        ui.locating = false;
        stopLocating?.();
        stopLocating = null;
    }

    /* ---------- Kortti ---------- */

    function openCard() {
        if (locked()) { showPaywall(); return; }
        card.open();
        startTap();
        render();
    }

    /** Kortti kiinni: mittaus jää, napautukset eivät enää lisää pisteitä. */
    function pause() {
        stopTap();
        stopLocate();
        card.close();
        sync();
    }

    function stop() {
        pause();
        ui.points = [];
        ui.accuracy = null;
        draw();
        sync();
    }

    function resultsHtml() {
        const n = ui.points.length;
        const loc = locale();
        const rows = [];
        if (n >= 2) rows.push([T.matka, muotoileMatka(pituus(ui.points), loc)]);
        if (n >= 3) {
            rows.push([T.ala, muotoileAla(pintaAla(ui.points), loc)]);
            rows.push([T.ymparys, muotoileMatka(ymparys(ui.points), loc)]);
        }
        const list = rows.length ? `<dl class="mi-tulokset">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
        const warn = n >= 4 && leikkaaItseaan(ui.points) ? `<p class="mi-varoitus">${esc(T.leikkaa)}</p>` : '';
        return `${list}${warn}<p class="mi-pieni">${esc(T.pisteita(n))}${ui.accuracy ? ` · ${esc(T.tarkkuus(ui.accuracy))}` : ''}</p>`;
    }

    function render() {
        sync();
        if (!card.isOpen) return;
        const n = ui.points.length;
        card.el.innerHTML = `${cardHeader({ title: T.otsikko, badge: kokeiluMerkki('mittaus', T.kokeilu), closeLabel: T.sulje })}
            <div class="mi-body">
                <p class="mi-teksti">${esc(ui.tapping ? T.ohje : T.tauko)}</p>
                ${n ? resultsHtml() : ''}
                <div class="mi-napit">
                    <button type="button" class="kortti-btn kortti-primary" data-mi="sijainti"${ui.locating ? ' disabled' : ''}>${esc(ui.locating ? T.haetaanSijaintia : T.omaSijainti)}</button>
                    <button type="button" class="kortti-btn" data-mi="kumoa"${n ? '' : ' disabled'}>${esc(T.kumoa)}</button>
                    <button type="button" class="kortti-btn" data-mi="tyhjenna"${n ? '' : ' disabled'}>${esc(T.tyhjenna)}</button>
                </div>
                <p class="mi-pieni">${esc(T.huom)}</p>
            </div>`;
    }

    card.el.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) return pause();
        const action = e.target.closest('[data-mi]')?.dataset.mi;
        if (action === 'sijainti') locate();
        else if (action === 'kumoa') { ui.points.pop(); ui.accuracy = null; draw(); render(); }
        else if (action === 'tyhjenna') { ui.points = []; ui.accuracy = null; draw(); render(); }
    });

    // Osto peruttu tai oikeus poistui kesken
    purchases.onChange(() => { if (locked() && (card.isOpen || ui.points.length)) stop(); });
}
