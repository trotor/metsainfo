import '../js/vendor/index.js';
import '../js/config.js';
import { describe, it, expect } from 'vitest';
import { toWgs, kokoa, geojson, kml, gpx, tiedostonimi, kuvionTiedot, xmlEsc } from '../js/vienti/logiikka.js';

const sq = (x, y, s = 100) => [[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]];
const parcel = {
    properties: { label: '999-1-1-1', nationalCadastralReference: '99900100010001' },
    parts: [{ geometry: { type: 'Polygon', coordinates: [sq(500000, 6800000, 1000)] } }]
};
const features = [
    { geometry: { type: 'Polygon', coordinates: [sq(500100, 6800100)] }, properties: { STANDNUMBER: 3, AREA: 1.2, VOLUME: 180, MAINTREESPECIES: 1, MEANAGE: 60, MEASUREMENTDATE: '2021-06-01T00:00:00Z' } },
    { geometry: { type: 'MultiPolygon', coordinates: [[sq(500300, 6800300)], [sq(500600, 6800600)]] }, properties: { STANDNUMBER: 4 } }
];
const huomiot = [{ point: [500050, 6800050], title: 'Kaato <tie> & "oja"', type: 'Tuulenkaato', text: 'Siirrä', created: '2026-11-20T10:00:00Z' }];
const kaikki = { rajat: true, kuviot: true, huomiot: true };

describe('vienti', () => {
    it('koordinaatit WGS84:ksi lon, lat -järjestyksessä', () => {
        const [lon, lat] = toWgs([500000, 6800000]);
        expect(lon).toBeCloseTo(27, 3); // TM35FIN:n keskimeridiaani
        expect(lat).toBeGreaterThan(61);
        expect(lat).toBeLessThan(61.5);
    });
    it('kokoaa rajat, kuviot ja huomiot valinnan mukaan', () => {
        const items = kokoa({ parcel, features, huomiot, mukaan: kaikki });
        expect(items.map(i => i.kind)).toEqual(['raja', 'kuvio', 'kuvio', 'huomio']);
        expect(kokoa({ parcel, features, huomiot, mukaan: { kuviot: true } }).length).toBe(2);
        expect(items[1].props).toMatchObject({ nimi: 'Kuvio 3', kuvio: 3, pinta_ala_ha: 1.2, tilavuus_m3_ha: 180, paapuulaji: 'Mänty', mittauspaiva: '2021-06-01' });
    });
    it('GeoJSON: FeatureCollection, geometriat säilyvät', () => {
        const fc = JSON.parse(geojson(kokoa({ parcel, features, huomiot, mukaan: kaikki })));
        expect(fc.type).toBe('FeatureCollection');
        expect(fc.features.map(f => f.geometry.type)).toEqual(['Polygon', 'Polygon', 'MultiPolygon', 'Point']);
        expect(fc.features[3].properties).toMatchObject({ kind: 'huomio', tyyppi: 'Tuulenkaato', luotu: '2026-11-20' });
        expect(fc.features[0].geometry.coordinates[0][0][0]).toBeCloseTo(27, 3);
    });
    it('KML: kansiot, monikulmiot ja eskapointi', () => {
        const x = kml(kokoa({ parcel, features, huomiot, mukaan: kaikki }), 'Testi & co');
        expect(x).toContain('<name>Testi &amp; co</name>');
        expect(x).toContain('<name>Kaato &lt;tie&gt; &amp; &quot;oja&quot;</name>');
        expect(x).toContain('<MultiGeometry>');
        expect(x.match(/<Folder>/g).length).toBe(3);
        expect(x).not.toMatch(/<tie>/);
        expect(new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror')).toBeNull();
    });
    it('GPX: alueet reitteinä renkaittain, huomiot reittipisteinä', () => {
        const x = gpx(kokoa({ parcel, features, huomiot, mukaan: kaikki }), 'Testi');
        expect(x.match(/<wpt /g).length).toBe(1);
        expect(x.match(/<trk>/g).length).toBe(3);
        expect(x.match(/<trkseg>/g).length).toBe(4); // raja 1 + kuvio 1 + moniosainen 2
        expect(x).toMatch(/<wpt lat="61\.\d+" lon="2[67]\.\d+">/);
        expect(new DOMParser().parseFromString(x, 'application/xml').querySelector('parsererror')).toBeNull();
    });
    it('tiedostonimet', () => {
        expect(tiedostonimi({ reference: '999-1-1-1' }, 'kml')).toBe('metsainfo-999-1-1-1.kml');
        expect(tiedostonimi({ valinta: true }, 'gpx')).toBe('metsainfo-valinta.gpx');
        expect(tiedostonimi({}, 'geojson')).toBe('metsainfo-huomiot.geojson');
        expect(tiedostonimi({ reference: 'Esimerkkimetsä 2/3' }, 'kml')).toBe('metsainfo-Esimerkkimetsä-23.kml');
    });
    it('kuvion tiedot ilman arvoja ja XML-eskapointi', () => {
        expect(kuvionTiedot({}, 4)).toMatchObject({ kuvio: 5, pinta_ala_ha: null, paapuulaji: null, mittauspaiva: null });
        expect(xmlEsc(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;');
    });
});
