/**
 * Tarjousvertailu Arvio-välilehdellä (js/ui/estimate.js), osa hinta-arviota ja
 * samaa kertaostoa. Vertailukohta on verkon hinta (ctx.prices), ei omat hinnat.
 * Suunnitelma: docs/plans/2026-12-26-tarjousvertailu-design.md
 *
 * Hinta tallentuu kirjoittaessa, joten kesken lomakkeen valmistuva hintahaku
 * (koko välilehden uudelleenpiirto) ei hävitä syötettyä. Kentästä poistuttaessa
 * päivitetään vain tulokset, jotta kohdistus pysyy lomakkeessa.
 */

import './tarjoukset.css';
import { estimateParcel, cuttingMethod } from '../pricing/estimate.js';
import { emptyTable } from '../pricing/prices.js';
import { formatPrice, parsePriceInput, METHOD_LABELS, SPECIES_LABELS } from '../pricing/format.js';
import { T as ARVIO } from '../ui/estimate-teksti.js';
import { shareTextFile } from '../platform/share.js';
import { formatNumber } from '../utils.js';
import { locale } from '../i18n.js';
import { asetaHinta, esimerkkitarjoukset, hakkuukuviot, kohdeAvain, kuvioAvain, tarjousHinta, vertaile, vertailuCsv } from './logiikka.js';
import { lueKohde, tallennaKohde, tyhjaKohde } from './varasto.js';
import { T } from './teksti.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kymmeniin = (v) => formatNumber(Math.round(v / 10) * 10, 0, locale());
const euro = (v) => `${kymmeniin(v)} €`;
const lajinimi = (r) => `${SPECIES_LABELS[r.species]}, ${ARVIO.lajite[r.assortment]}`;

/** Näkymän tila kontekstissa (kiinteistö tai esimerkkimetsä); nollautuu kiinteistön vaihtuessa. */
function tila(ctx) {
    if (!ctx.tarjoukset) {
        const avain = ctx.demo ? null : kohdeAvain(ctx);
        ctx.tarjoukset = { avain, kohde: avain ? lueKohde(avain) : tyhjaKohde(), auki: Boolean(ctx.demo), kuviotAuki: false, muokattava: null, poisto: null, eiTallennu: false, esimerkit: false };
    }
    return ctx.tarjoukset;
}

function laske(ctx) {
    const s = tila(ctx);
    const kaikki = hakkuukuviot(ctx.features);
    const mukana = kaikki.filter(f => !s.kohde.pois.includes(kuvioAvain(f)));
    const rivit = estimateParcel(mukana, ctx.prices?.table || emptyTable()).assortments;
    if (ctx.demo && !s.esimerkit && ctx.prices) {
        s.esimerkit = true;
        // Hitaan hintahaun aikana lisätty oma tarjous säilyy
        s.kohde.tarjoukset = [...s.kohde.tarjoukset, ...esimerkkitarjoukset(rivit, T.esimerkkiNimet)];
    }
    return { s, kaikki, mukana, rivit, ...vertaile(rivit, s.kohde.tarjoukset) };
}

const nimi = (s) => (t) => t.nimi?.trim() || T.nimeton(s.kohde.tarjoukset.indexOf(t) + 1);

function tallenna(ctx) {
    const s = tila(ctx);
    if (!ctx.demo) s.eiTallennu = !tallennaKohde(s.avain, s.kohde);
}

/* ---------- Piirto ---------- */

export function tarjousvertailuHtml(ctx) {
    const s = tila(ctx);
    const n = s.kohde.tarjoukset.length;
    // Esimerkkitarjoukset syntyvät vasta laskennassa: lasketaan ennen otsikkoa
    const runko = s.auki ? runkoHtml(ctx) : '';
    return `<div class="trj">
        <button type="button" class="est-prices-head" data-trj="auki" aria-expanded="${s.auki}">
            <span><b>${T.otsikko}</b> ${T.maara(ctx.demo ? s.kohde.tarjoukset.length : n)}</span><span class="est-prices-act">${s.auki ? T.piilota : T.nayta}</span>
        </button>
        <div class="trj-runko"${s.auki ? '' : ' hidden'}>${runko}</div>
    </div>`;
}

function runkoHtml(ctx) {
    const d = laske(ctx);
    if (!d.kaikki.length) return `<p class="est-muted">${T.eiHakkuita}</p>`;
    const { s } = d;
    const muokattava = s.kohde.tarjoukset.find(t => t.id === s.muokattava);
    return `${s.kohde.tarjoukset.length ? '' : `<p class="est-muted">${T.esittely}</p>`}
        <div class="trj-tulokset" aria-live="polite">${tuloksetHtml(d)}</div>
        ${s.kuviotAuki ? kuviotHtml(d) : ''}
        ${muokattava && d.rivit.length ? lomakeHtml(d, muokattava) : ''}
        <div class="est-actions">
            ${muokattava ? '' : `<button type="button" class="est-btn-outline" data-trj="lisaa"${d.rivit.length ? '' : ' disabled'}>${T.lisaa}</button>`}
            ${muokattava || !d.tulokset.some(t => !t.tyhja) ? '' : `<button type="button" class="est-btn-outline" data-trj="jaa">${T.jaa}</button>`}
        </div>
        <p class="est-muted">${T.hieno}</p>`;
}

function tuloksetHtml({ s, kaikki, mukana, rivit, tulokset, suurin, etumatka }) {
    const m3 = rivit.reduce((a, r) => a + r.volume, 0);
    const alueTiedossa = rivit.length > 0 && rivit.every(r => r.price !== null);
    const kuviorivi = `<div class="trj-kuviorivi"><span>${T.kuvioita(mukana.length, kaikki.length, kymmeniin(m3))}</span>
        <button type="button" class="est-link" data-trj="kuviot" aria-expanded="${s.kuviotAuki}">${s.kuviotAuki ? T.kuviotValmis : T.valitseKuviot}</button></div>`;
    if (!rivit.length) return `${kuviorivi}<div class="est-warn">${T.eiKuvioita}</div>`;
    const lista = tulokset.map(t => {
        const paras = t.tarjous.id === suurin;
        const ero = t.ero === null ? '' : Math.abs(t.ero) < 5 ? T.eroSama : t.ero > 0 ? T.eroYli(euro(t.ero)) : T.eroAlle(euro(-t.ero));
        return `<li class="trj-tarjous${paras ? ' suurin' : ''}">
            <div class="trj-ylarivi"><span class="trj-nimi">${esc(nimi(s)(t.tarjous))}</span>
                <b>${t.tyhja ? '–' : `≈ ${euro(t.summa)}`}</b></div>
            ${paras ? `<div class="trj-suurin">${T.suurin(euro(etumatka))}</div>` : ''}
            <div class="trj-alarivi"><span>${t.tyhja ? T.eiHintojaViela : [T.keski(formatPrice(t.summa / t.maara)), ero].filter(Boolean).join(' · ')}</span>
                ${t.tarjous.id === s.muokattava ? '' : `<button type="button" class="est-link" data-trj="muokkaa" data-id="${esc(t.tarjous.id)}" aria-label="${T.muokkaa}: ${esc(nimi(s)(t.tarjous))}">${T.muokkaa}</button>`}</div>
            ${!t.tyhja && t.puuttuu ? `<div class="est-warn">${T.puuttuu(t.puuttuu)}</div>` : ''}
        </li>`;
    }).join('');
    return `${kuviorivi}
        ${tulokset.length ? `<ul class="trj-lista">${lista}</ul>` : ''}
        ${alueTiedossa ? `<div class="trj-alue"><span>${T.alueenHinnoilla}</span><span>≈ ${euro(rivit.reduce((a, r) => a + r.value, 0))}</span></div>` : ''}
        ${s.eiTallennu ? `<div class="est-warn">${T.eiTallennu}</div>` : ''}`;
}

function kuviotHtml({ s, kaikki }) {
    const lista = [...kaikki].sort((a, b) => (a.properties.STANDNUMBER ?? 0) - (b.properties.STANDNUMBER ?? 0));
    return `<fieldset class="trj-kuviot"><legend class="est-muted">${T.kuviotOhje}</legend>${lista.map(f => {
        const p = f.properties;
        const avain = kuvioAvain(f);
        return `<label><input type="checkbox" data-trj-kuvio="${esc(avain)}"${s.kohde.pois.includes(avain) ? '' : ' checked'}> ${esc(T.kuvio(p.STANDNUMBER ?? '–', METHOD_LABELS[cuttingMethod(p.CUTTINGTYPE)].toLowerCase(), p.CUTTINGPROPOSALYEAR))}</label>`;
    }).join('')}</fieldset>`;
}

function lomakeHtml({ s, rivit }, tarjous) {
    const ryhmitelty = new Set(rivit.map(r => r.method)).size > 1;
    const kentat = rivit.map((r, i) => {
        const vali = ryhmitelty && (i === 0 || rivit[i - 1].method !== r.method)
            ? `<tr class="trj-ryhma"><td colspan="3">${METHOD_LABELS[r.method]}</td></tr>` : '';
        return `${vali}<tr><td>${lajinimi(r)}</td><td class="trj-aluehinta">${r.price === null ? '–' : formatPrice(r.price)}</td>
            <td><input inputmode="decimal" autocomplete="off" class="trj-hinta" data-m="${r.method}" data-s="${r.species}" data-a="${r.assortment}" value="${formatPrice(tarjousHinta(tarjous, r))}" aria-label="${METHOD_LABELS[r.method]}, ${lajinimi(r)}, ${T.hinta}"></td></tr>`;
    }).join('');
    return `<div class="trj-lomake" data-id="${esc(tarjous.id)}">
        <label class="trj-ostaja">${T.ostaja} <input type="text" class="trj-nimikentta" maxlength="60" autocomplete="off" placeholder="${T.ostajaVihje}" value="${esc(tarjous.nimi)}"></label>
        <table class="est-table"><thead><tr><th>${T.era}</th><th class="trj-aluehinta">${T.alue}</th><th>${T.hinta}</th></tr></thead><tbody>${kentat}</tbody></table>
        <div class="est-error trj-virhe" role="alert" hidden>${T.virheellinen}</div>
        <div class="est-actions">
            <button type="button" class="est-btn" data-trj="valmis">${T.valmis}</button>
            <button type="button" class="est-link trj-poista" data-trj="poista">${s.poisto === tarjous.id ? T.poistaVarmista : T.poista}</button>
        </div>
    </div>`;
}

/* ---------- Tapahtumat ---------- */

/** Kerran käynnistyksessä: ctxOf(el) antaa kontekstin, piirra() uudelleenpiirtää Arvio-välilehden. */
export function kytkeTarjousvertailu({ ctxOf, piirra, alueenNimi }) {
    const kohdistus = (valitsin) => document.querySelector(valitsin)?.focus();
    const juuri = (ctx) => `.estimate-root[data-ctx="${ctx.demo ? 'demo' : 'parcel'}"]`;

    document.addEventListener('click', (e) => {
        const btn = e.target.closest?.('[data-trj]');
        if (!btn) return;
        const ctx = ctxOf(btn);
        const s = tila(ctx);
        const oli = s.poisto;
        s.poisto = null;
        switch (btn.dataset.trj) {
            case 'auki': s.auki = !s.auki; break;
            case 'kuviot': s.kuviotAuki = !s.kuviotAuki; break;
            case 'lisaa': {
                const id = `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
                s.kohde.tarjoukset.push({ id, nimi: '', hinnat: {} });
                s.muokattava = id;
                piirra();
                kohdistus(`${juuri(ctx)} .trj-nimikentta`);
                return;
            }
            case 'muokkaa':
                siivoa(ctx);
                s.muokattava = btn.dataset.id;
                piirra();
                kohdistus(`${juuri(ctx)} .trj-nimikentta`);
                return;
            case 'valmis': siivoa(ctx); s.muokattava = null; break;
            case 'poista':
                if (oli !== s.muokattava) { s.poisto = s.muokattava; btn.textContent = T.poistaVarmista; return; }
                s.kohde.tarjoukset = s.kohde.tarjoukset.filter(t => t.id !== s.muokattava);
                s.muokattava = null;
                tallenna(ctx);
                break;
            case 'jaa': jaa(ctx, alueenNimi); return;
        }
        piirra();
        kohdistus(`${juuri(ctx)} [data-trj="${btn.dataset.trj === 'auki' || btn.dataset.trj === 'kuviot' ? btn.dataset.trj : 'lisaa'}"]`);
    });

    document.addEventListener('input', (e) => {
        const el = e.target;
        const lomake = el.closest?.('.trj-lomake');
        if (!lomake) return;
        const ctx = ctxOf(el);
        const tarjous = tila(ctx).kohde.tarjoukset.find(t => t.id === lomake.dataset.id);
        if (!tarjous) return;
        if (el.matches('.trj-nimikentta')) tarjous.nimi = el.value;
        else if (el.matches('.trj-hinta')) {
            const { m, s, a } = el.dataset;
            // Virheellinen syöte ei ole hinta: tarjous näkyy vajaana, kunnes se korjataan
            tarjous.hinnat = asetaHinta(tarjous.hinnat, { method: m, species: s, assortment: a }, parsePriceInput(el.value));
        }
        tallenna(ctx);
    });

    document.addEventListener('change', (e) => {
        const el = e.target;
        if (el.matches?.('[data-trj-kuvio]')) {
            const ctx = ctxOf(el);
            const { kohde } = tila(ctx);
            const avain = el.dataset.trjKuvio;
            kohde.pois = kohde.pois.filter(k => k !== avain);
            if (!el.checked) kohde.pois.push(avain);
            tallenna(ctx);
            piirra();
            kohdistus(`${juuri(ctx)} [data-trj-kuvio="${CSS.escape(avain)}"]`);
            return;
        }
        const lomake = el.closest?.('.trj-lomake');
        if (!lomake) return;
        if (el.matches('.trj-hinta')) {
            el.setAttribute('aria-invalid', String(el.value.trim() !== '' && parsePriceInput(el.value) === null));
            lomake.querySelector('.trj-virhe').hidden = !lomake.querySelector('[aria-invalid="true"]');
        }
        const tulokset = el.closest('.trj').querySelector('.trj-tulokset');
        tulokset.innerHTML = tuloksetHtml(laske(ctxOf(el)));
    });
}

/** Kokonaan tyhjäksi jätetty tarjous poistetaan, kun lomake suljetaan. */
function siivoa(ctx) {
    const s = tila(ctx);
    const hintoja = (t) => Object.values(t.hinnat).some(m => Object.values(m).some(l => Object.keys(l).length));
    s.kohde.tarjoukset = s.kohde.tarjoukset.filter(t => t.nimi.trim() || hintoja(t));
    tallenna(ctx);
}

async function jaa(ctx, alueenNimi) {
    const { s, mukana, rivit, tulokset } = laske(ctx);
    const kohde = ctx.demo ? ARVIO.esimerkkiRaportissa : (ctx.label || (ctx.valinta ? ARVIO.tiedostoValinta : ARVIO.tiedostoKiinteisto));
    const ryhmitelty = new Set(rivit.map(r => r.method)).size > 1;
    const csv = vertailuCsv({
        kohde,
        hinnat: ctx.prices ? `${alueenNimi(ctx.region)}, ${ctx.prices.source} ${ctx.prices.periodLabel}` : '–',
        kuviot: mukana.map(f => f.properties.STANDNUMBER ?? '–').sort((a, b) => a - b).join(', '),
        rivit, tulokset, nimi: nimi(s), C: T.csv,
        lajinimi: (r) => (ryhmitelty ? `${METHOD_LABELS[r.method]}: ${lajinimi(r)}` : lajinimi(r))
    });
    try {
        await shareTextFile(T.tiedosto((ctx.demo ? ARVIO.tiedostoEsimerkki : kohde).replace(/[^\w-]+/g, '_')), csv);
    } catch {
        // Jakaminen peruttu tai ei mahdollinen
    }
}
