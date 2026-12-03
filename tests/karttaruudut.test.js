import { describe, it, expect, afterEach, vi } from 'vitest';
import '../js/vendor/index.js';
import { createTileLayer, setRuutuLahde } from '../js/karttaruudut.js';

const URL_POHJA = 'https://example.invalid/{z}/{x}/{y}.png';
const c = { x: 3, y: 4, z: 14 };

function taso() {
    const t = createTileLayer('peruskartta', URL_POHJA);
    // getTileUrl tarvitsee kartan vain zoomin takia
    t._map = { getZoom: () => 14, options: { crs: { infinite: true } } };
    t._tileZoom = 14;
    return t;
}

afterEach(() => setRuutuLahde(null));

describe('karttaruudut', () => {
    it('ilman lähdettä ruutu tulee verkosta kuten L.tileLayer', () => {
        const tile = taso().createTile(c, () => {});
        expect(tile.src).toBe('https://example.invalid/14/3/4.png');
    });
    it('tallessa oleva ruutu luetaan ensin laitteelta', async () => {
        globalThis.URL.createObjectURL = vi.fn(() => 'blob:ruutu');
        const hae = vi.fn(async () => new Blob(['x']));
        setRuutuLahde({ tallessa: () => true, hae });
        const tile = taso().createTile(c, () => {});
        expect(tile.getAttribute('src')).toBeNull();
        await Promise.resolve(); await Promise.resolve();
        expect(hae).toHaveBeenCalledWith('peruskartta', c);
        expect(tile.src).toBe('blob:ruutu');
    });
    it('ei tallessa: verkosta, eikä lähdettä kysytä ennen virhettä', () => {
        const hae = vi.fn();
        setRuutuLahde({ tallessa: () => false, hae });
        const tile = taso().createTile(c, () => {});
        expect(tile.src).toBe('https://example.invalid/14/3/4.png');
        expect(hae).not.toHaveBeenCalled();
    });
    it('verkkovirheessä ruutu haetaan laitteelta', async () => {
        globalThis.URL.createObjectURL = vi.fn(() => 'blob:vara');
        const hae = vi.fn(async () => new Blob(['x']));
        setRuutuLahde({ tallessa: () => false, hae });
        const tile = taso().createTile(c, () => {});
        tile.dispatchEvent(new Event('error'));
        await Promise.resolve(); await Promise.resolve();
        expect(hae).toHaveBeenCalledOnce();
        expect(tile.src).toBe('blob:vara');
    });
});
