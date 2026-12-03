/**
 * Vienti (#42): kiinteistön rajat, kuviot ja huomiot GeoJSON-, KML- ja
 * GPX-tiedostoksi. Sisäiset koordinaatit ovat EPSG:3067; tiedostoihin WGS84
 * (lon, lat), 6 desimaalia (noin 0,1 m). Puhtaita funktioita.
 *
 * Kohde: { kind: 'raja' | 'kuvio' | 'huomio', geometry (EPSG:3067), props: { nimi, … } }
 */

import { codeName } from '../koodit.js';

const r6 = (v) => Math.round(v * 1e6) / 1e6;

/** [x, y] EPSG:3067 → [lon, lat] WGS84, 6 desimaalia. */
export function toWgs([x, y]) {
    const [lon, lat] = proj4('EPSG:3067', 'WGS84', [x, y]);
    return [r6(lon), r6(lat)];
}

function mapCoords(c) {
    return typeof c[0] === 'number' ? toWgs(c) : c.map(mapCoords);
}

/** Geometria WGS84:ksi (Point, Polygon, MultiPolygon …). */
export function geometryToWgs(g) {
    return g ? { type: g.type, coordinates: mapCoords(g.coordinates) } : null;
}

const isArea = (g) => g && (g.type === 'Polygon' || g.type === 'MultiPolygon');

/** Kuvion ominaisuustiedot vientiin (nimet koodistosta valitulla kielellä). */
export function kuvionTiedot(p = {}, index = 0) {
    const date = p.MEASUREMENTDATE ? new Date(p.MEASUREMENTDATE) : null;
    return {
        kuvio: p.STANDNUMBER ?? index + 1,
        pinta_ala_ha: p.AREA ?? null,
        tilavuus_m3_ha: p.VOLUME ?? null,
        paapuulaji: codeName('treeSpecies', p.MAINTREESPECIES) || null,
        ika_v: p.MEANAGE ?? null,
        kehitysluokka: codeName('developmentClass', p.DEVELOPMENTCLASS) || p.DEVELOPMENTCLASS || null,
        kasvupaikka: codeName('fertilityClass', p.FERTILITYCLASS) || null,
        hakkuuehdotus: codeName('cuttingType', p.CUTTINGTYPE) || null,
        hakkuuvuosi: p.CUTTINGPROPOSALYEAR ?? null,
        mittauspaiva: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : null
    };
}

/**
 * Kokoaa vietävät kohteet. parcel: yhteenvedon kiinteistö (osat parts-kentässä),
 * features: kuviot, huomiot: [{ point, title, type, text, created }].
 */
export function kokoa({ parcel = null, features = [], huomiot = [], mukaan = {}, nimet = {} }) {
    const items = [];
    if (mukaan.rajat && parcel) {
        const parts = parcel.parts ? parcel.parts : [parcel];
        const nimi = parcel.properties?.label || parcel.properties?.nationalCadastralReference || nimet.raja || 'Raja';
        parts.forEach((part, i) => {
            if (isArea(part.geometry)) items.push({ kind: 'raja', geometry: part.geometry, props: { nimi: parts.length > 1 ? `${nimi} (${i + 1})` : nimi } });
        });
    }
    if (mukaan.kuviot) {
        features.forEach((f, i) => {
            if (!isArea(f.geometry)) return;
            const tiedot = kuvionTiedot(f.properties, i);
            items.push({ kind: 'kuvio', geometry: f.geometry, props: { nimi: `${nimet.kuvio || 'Kuvio'} ${tiedot.kuvio}`, ...tiedot } });
        });
    }
    if (mukaan.huomiot) {
        for (const h of huomiot) {
            if (!Array.isArray(h.point)) continue;
            items.push({
                kind: 'huomio', geometry: { type: 'Point', coordinates: h.point },
                props: { nimi: h.title || '', tyyppi: h.type || '', teksti: h.text || '', luotu: h.created ? String(h.created).slice(0, 10) : '' }
            });
        }
    }
    return items;
}

/* ---------- GeoJSON (RFC 7946) ---------- */

export function geojson(items) {
    return JSON.stringify({
        type: 'FeatureCollection',
        features: items.map(i => ({ type: 'Feature', geometry: geometryToWgs(i.geometry), properties: { kind: i.kind, ...i.props } }))
    }, null, 1);
}

/* ---------- XML (KML, GPX) ---------- */

export const xmlEsc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));

const ringsOf = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []);

function kmlCoords(ring) {
    return ring.map(p => toWgs(p).join(',')).join(' ');
}

function kmlGeometry(g) {
    if (g.type === 'Point') return `<Point><coordinates>${toWgs(g.coordinates).join(',')}</coordinates></Point>`;
    const polys = ringsOf(g).map(poly => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${kmlCoords(poly[0])}</coordinates></LinearRing></outerBoundaryIs>${poly.slice(1).map(h => `<innerBoundaryIs><LinearRing><coordinates>${kmlCoords(h)}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`);
    return polys.length === 1 ? polys[0] : `<MultiGeometry>${polys.join('')}</MultiGeometry>`;
}

function kmlDescription(props) {
    const rows = Object.entries(props).filter(([k, v]) => k !== 'nimi' && v != null && v !== '');
    return rows.length ? `<description>${xmlEsc(rows.map(([k, v]) => `${k}: ${v}`).join('\n'))}</description>` : '';
}

const KML_STYLES = `<Style id="raja"><LineStyle><color>ff1c1cb9</color><width>3</width></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style>
<Style id="kuvio"><LineStyle><color>ff2f6b1f</color><width>1.5</width></LineStyle><PolyStyle><color>402f6b1f</color></PolyStyle></Style>
<Style id="huomio"><IconStyle><color>ff0953b4</color></IconStyle></Style>`;

/** KML 2.2: kansiot rajoille, kuvioille ja huomioille. kansiot: { raja, kuvio, huomio } otsikot. */
export function kml(items, nimi, kansiot = { raja: 'Rajat', kuvio: 'Kuviot', huomio: 'Huomiot' }) {
    const folders = ['raja', 'kuvio', 'huomio'].map(kind => {
        const list = items.filter(i => i.kind === kind);
        if (!list.length) return '';
        return `<Folder><name>${xmlEsc(kansiot[kind])}</name>\n${list.map(i => `<Placemark><name>${xmlEsc(i.props.nimi)}</name>${kmlDescription(i.props)}<styleUrl>#${kind}</styleUrl>${kmlGeometry(i.geometry)}</Placemark>`).join('\n')}\n</Folder>`;
    }).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${xmlEsc(nimi)}</name>
${KML_STYLES}
${folders}
</Document></kml>
`;
}

/* ---------- GPX 1.1 ---------- */

const gpxPt = (tag, p) => { const [lon, lat] = toWgs(p); return `<${tag} lat="${lat}" lon="${lon}"/>`; };

/** GPX 1.1: alueiden renkaat reitteinä (trk, rengas = trkseg), huomiot reittipisteinä (wpt). */
export function gpx(items, nimi) {
    const wpts = items.filter(i => i.geometry.type === 'Point').map(i => {
        const [lon, lat] = toWgs(i.geometry.coordinates);
        const desc = [i.props.tyyppi, i.props.teksti].filter(Boolean).join(': ');
        return `<wpt lat="${lat}" lon="${lon}"><name>${xmlEsc(i.props.nimi)}</name>${desc ? `<desc>${xmlEsc(desc)}</desc>` : ''}${i.props.tyyppi ? `<type>${xmlEsc(i.props.tyyppi)}</type>` : ''}</wpt>`;
    });
    const trks = items.filter(i => isArea(i.geometry)).map(i => {
        const segs = ringsOf(i.geometry).flat().map(ring => `<trkseg>${ring.map(p => gpxPt('trkpt', p)).join('')}</trkseg>`).join('');
        return `<trk><name>${xmlEsc(i.props.nimi)}</name><type>${i.kind}</type>${segs}</trk>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Metsäinfo" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>${xmlEsc(nimi)}</name></metadata>
${[...wpts, ...trks].join('\n')}
</gpx>
`;
}

/* ---------- Tiedosto ---------- */

export const MUODOT = {
    geojson: { ext: 'geojson', mime: 'application/geo+json' },
    kml: { ext: 'kml', mime: 'application/vnd.google-earth.kml+xml' },
    gpx: { ext: 'gpx', mime: 'application/gpx+xml' }
};

/** metsainfo-<tunnus>.<ext>; valinta → metsainfo-valinta, ei kumpaakaan → metsainfo-huomiot. */
export function tiedostonimi({ reference = null, valinta = false } = {}, muoto = 'geojson') {
    const base = valinta ? 'valinta' : reference
        ? String(reference).trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '')
        : 'huomiot';
    return `metsainfo-${base || 'vienti'}.${MUODOT[muoto].ext}`;
}

/** Tiedoston sisältö valitussa muodossa. */
export function sisalto(items, muoto, nimi, kansiot) {
    if (muoto === 'kml') return kml(items, nimi, kansiot);
    if (muoto === 'gpx') return gpx(items, nimi);
    return geojson(items);
}
