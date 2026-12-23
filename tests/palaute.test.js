import { describe, it, expect, vi } from 'vitest';
import { palauteUrl } from '../js/palaute/logiikka.js';
import { openExternal } from '../js/platform/ulkoinen.js';

describe('palauteUrl', () => {
    it('kertoo sovelluksen, version, alustan ja kielen, ei muuta', () => {
        expect(palauteUrl({ versio: '4.4.0', alusta: 'ios', kieli: 'fi' }))
            .toBe('https://inetor.fi/feedback/?app=metsainfo&v=4.4.0&p=ios&lang=fi');
    });

    it('koodaa arvot eikä anna niiden lisätä parametreja', () => {
        const url = new URL(palauteUrl({ versio: '4.4 b&x=1', alusta: 'web', kieli: 'sv#y' }));
        expect([...url.searchParams.keys()]).toEqual(['app', 'v', 'p', 'lang']);
        expect(url.searchParams.get('v')).toBe('4.4 b&x=1');
        expect(url.hash).toBe('');
    });

    it('jättää puuttuvan version pois', () => {
        expect(palauteUrl({ versio: '', alusta: 'web', kieli: 'en' })).not.toContain('v=');
    });
});

describe('openExternal', () => {
    it('avaa https-osoitteen uuteen välilehteen ilman avaajaviitettä', () => {
        let nahty;
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
            nahty = { href: this.href, target: this.target, rel: this.rel };
        });
        expect(openExternal('https://inetor.fi/feedback/')).toBe(true);
        expect(nahty).toEqual({ href: 'https://inetor.fi/feedback/', target: '_blank', rel: 'noopener noreferrer' });
        expect(document.querySelector('a[target="_blank"]')).toBeNull();
        click.mockRestore();
    });

    it('ei avaa muita kuin https-osoitteita', () => {
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        for (const osoite of ['javascript:alert(1)', 'http://inetor.fi/', '/feedback/', '']) expect(openExternal(osoite)).toBe(false);
        expect(click).not.toHaveBeenCalled();
        click.mockRestore();
    });
});
