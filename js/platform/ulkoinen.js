/**
 * Avaa verkkosivun sovelluksen ulkopuolella: verkossa uusi välilehti, iOS- ja
 * Android-sovelluksessa puhelimen selain (Capacitor ohjaa target="_blank"
 * -linkit sinne). Linkkinä eikä window.open()ina, jotta ponnahdusikkunoiden
 * esto ei koske sitä. Vain https.
 */
export function openExternal(href, doc = document) {
    if (!/^https:\/\//.test(href)) return false;
    const a = doc.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.hidden = true;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    return true;
}
