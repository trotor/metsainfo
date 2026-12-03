/**
 * Pohjakarttojen ruututasot. Lisäosa voi antaa ruuduille lähteen laitteelta
 * (setRuutuLahde, esim. maastoon tallennetut ruudut, js/maastoon/); ilman
 * lähdettä taso toimii täsmälleen kuten L.tileLayer.
 *
 * Lähde: { tallessa(avain, coords) → boolean (synkroninen),
 *          hae(avain, coords) → Promise<Blob | null> }
 * - tallessa oleva ruutu luetaan ensin laitteelta (säästää heikkoa yhteyttä)
 * - muut haetaan verkosta; jos haku epäonnistuu, kokeillaan vielä laitteelta
 */

let lahde = null;

export function setRuutuLahde(uusi) {
    lahde = uusi || null;
}

/** Ruututaso, jonka ruudut voivat tulla laitteelta. avain: 'peruskartta' | 'taustakartta' | 'ortokuva'. */
export function createTileLayer(avain, url, options = {}) {
    return new RuutuTaso(url, { ...options, ruutuAvain: avain });
}

const RuutuTaso = L.TileLayer.extend({
    createTile(coords, done) {
        if (!lahde) return L.TileLayer.prototype.createTile.call(this, coords, done);
        const avain = this.options.ruutuAvain;
        const tile = document.createElement('img');
        tile.alt = '';
        tile.setAttribute('role', 'presentation');
        let laitteelta = false;

        const blobUrl = (blob) => {
            laitteelta = true;
            tile.src = URL.createObjectURL(blob);
        };
        const vapauta = () => { if (tile.src.startsWith('blob:')) URL.revokeObjectURL(tile.src); };

        L.DomEvent.on(tile, 'load', () => { vapauta(); this._tileOnLoad(done, tile); });
        L.DomEvent.on(tile, 'error', (e) => {
            vapauta();
            // Verkko ei vastannut: vielä laitteelta, jos ruutu (tai sen ylempi taso) on tallessa
            if (!laitteelta && lahde) {
                laitteelta = true;
                lahde.hae(avain, coords).then(blob => {
                    if (blob) tile.src = URL.createObjectURL(blob);
                    else this._tileOnError(done, tile, e);
                }, () => this._tileOnError(done, tile, e));
                return;
            }
            this._tileOnError(done, tile, e);
        });

        const verkosta = () => { tile.src = this.getTileUrl(coords); };
        if (lahde.tallessa(avain, coords)) {
            lahde.hae(avain, coords).then(blob => (blob ? blobUrl(blob) : verkosta()), verkosta);
        } else {
            verkosta();
        }
        return tile;
    }
});
